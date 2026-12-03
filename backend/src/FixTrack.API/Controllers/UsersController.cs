using FixTrack.Application.DTOs.Users;
using FixTrack.Infrastructure.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using OpenIddict.Validation.AspNetCore;
using static OpenIddict.Abstractions.OpenIddictConstants;

namespace FixTrack.API.Controllers;

[Authorize(AuthenticationSchemes = OpenIddictValidationAspNetCoreDefaults.AuthenticationScheme)]
[Route("api/[controller]")]
[ApiController]
public class UsersController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ILogger<UsersController> _logger;

    public UsersController(
        UserManager<ApplicationUser> userManager,
        ILogger<UsersController> logger)
    {
        _userManager = userManager;
        _logger = logger;
    }

    [HttpGet]
    [Authorize(Roles = "Admin,Receptionist")]
    public async Task<ActionResult<IReadOnlyList<UserResponse>>> GetAll(
        [FromQuery] string? role)
    {
        if (role is not null && !IdentityRoleSeeder.Roles.Contains(role))
        {
            ModelState.AddModelError(nameof(role), $"Invalid role: {role}.");
            return ValidationProblem(ModelState);
        }

        string[] rolesToList = role is null ? IdentityRoleSeeder.Roles : [role];

        var users = new List<UserResponse>();

        foreach (var roleName in rolesToList)
        {
            var usersInRole = await _userManager.GetUsersInRoleAsync(roleName);

            users.AddRange(usersInRole.Select(user => MapToResponse(user, roleName)));
        }

        // Pasif kullanıcılar da listelenir (yönetim ekranı için); istemci isActive'e göre süzer.
        return Ok(users.OrderBy(user => user.FullName).ToList());
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<UserResponse>> Create(CreateUserRequest request)
    {
        var user = new ApplicationUser
        {
            UserName = request.Email,
            Email = request.Email,
            EmailConfirmed = true,
            FullName = request.FullName
        };

        var createResult = await _userManager.CreateAsync(user, request.Password);

        if (!createResult.Succeeded)
        {
            return IdentityErrors(createResult);
        }

        var roleResult = await _userManager.AddToRoleAsync(user, request.Role);

        if (!roleResult.Succeeded)
        {
            // Rolsüz kullanıcı kalmasın: oluşturulan kullanıcıyı geri al.
            await _userManager.DeleteAsync(user);
            return IdentityErrors(roleResult);
        }

        _logger.LogInformation(
            "User {UserId} created with role {Role}.",
            user.Id,
            request.Role);

        return StatusCode(StatusCodes.Status201Created, MapToResponse(user, request.Role));
    }

    [HttpPut("{userId:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<UserResponse>> Update(Guid userId, UpdateUserRequest request)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());

        if (user is null)
        {
            return NotFound();
        }

        var isActive = request.IsActive!.Value;
        var currentRoles = await _userManager.GetRolesAsync(user);

        // Admin kendi hesabını pasifleştirir veya kendi Admin rolünü kaldırırsa
        // sisteme yönetici olarak giremez hale gelebilir.
        var isSelf = User.FindFirst(Claims.Subject)?.Value == userId.ToString();

        if (isSelf && (!isActive || request.Role != "Admin"))
        {
            return Problem(
                statusCode: StatusCodes.Status409Conflict,
                title: "Cannot change own account.",
                detail: "You cannot deactivate your own account or remove your own Admin role.");
        }

        user.FullName = request.FullName;
        user.IsActive = isActive;

        var updateResult = await _userManager.UpdateAsync(user);

        if (!updateResult.Succeeded)
        {
            return IdentityErrors(updateResult);
        }

        // Projede her kullanıcının tek rolü var: rol değiştiyse eskisini kaldırıp yenisini ekle.
        if (!currentRoles.SequenceEqual([request.Role]))
        {
            var removeResult = await _userManager.RemoveFromRolesAsync(user, currentRoles);

            if (!removeResult.Succeeded)
            {
                return IdentityErrors(removeResult);
            }

            var addResult = await _userManager.AddToRoleAsync(user, request.Role);

            if (!addResult.Succeeded)
            {
                return IdentityErrors(addResult);
            }
        }

        _logger.LogInformation(
            "User {UserId} updated: role {Role}, active {IsActive}.",
            user.Id,
            request.Role,
            isActive);

        return Ok(MapToResponse(user, request.Role));
    }

    private static UserResponse MapToResponse(ApplicationUser user, string role)
    {
        return new UserResponse
        {
            UserId = user.Id,
            FullName = user.FullName,
            Email = user.Email!,
            Role = role,
            IsActive = user.IsActive
        };
    }

    private ActionResult IdentityErrors(IdentityResult result)
    {
        foreach (var error in result.Errors)
        {
            ModelState.AddModelError(error.Code, error.Description);
        }

        return ValidationProblem(ModelState);
    }
}
