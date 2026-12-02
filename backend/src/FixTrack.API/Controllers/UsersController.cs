using FixTrack.Application.DTOs.Users;
using FixTrack.Infrastructure.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using OpenIddict.Validation.AspNetCore;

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

            users.AddRange(usersInRole.Select(user => new UserResponse
            {
                UserId = user.Id,
                Email = user.Email!,
                Role = roleName
            }));
        }

        return Ok(users.OrderBy(user => user.Email).ToList());
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<UserResponse>> Create(CreateUserRequest request)
    {
        var user = new ApplicationUser
        {
            UserName = request.Email,
            Email = request.Email,
            EmailConfirmed = true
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

        var response = new UserResponse
        {
            UserId = user.Id,
            Email = request.Email,
            Role = request.Role
        };

        return StatusCode(StatusCodes.Status201Created, response);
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