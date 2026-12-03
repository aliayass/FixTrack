using FixTrack.Application.DTOs.ServiceOrders;
using FixTrack.Application.Interfaces.Services;
using FixTrack.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OpenIddict.Validation.AspNetCore;
using static OpenIddict.Abstractions.OpenIddictConstants;

namespace FixTrack.API.Controllers;

[Authorize(AuthenticationSchemes = OpenIddictValidationAspNetCoreDefaults.AuthenticationScheme)]
[Route("api/[controller]")]
[ApiController]
public class ServiceOrdersController : ControllerBase
{
    private readonly IServiceOrderService _serviceOrderService;
    private readonly ILogger<ServiceOrdersController> _logger;

    public ServiceOrdersController(
        IServiceOrderService serviceOrderService,
        ILogger<ServiceOrdersController> logger)
    {
        _serviceOrderService = serviceOrderService;
        _logger = logger;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ServiceOrderListItemResponse>>> GetAll(
        [FromQuery] ServiceStatus? status,
        [FromQuery] Guid? customerId,
        CancellationToken cancellationToken)
    {
        if (status.HasValue && !Enum.IsDefined(status.Value))
        {
            ModelState.AddModelError(nameof(status), $"Invalid status value: {(int)status.Value}.");
            return ValidationProblem(ModelState);
        }

        // Geçersiz GUID (ör. ?customerId=abc) model binding'de yakalanır, otomatik 400 döner.
        // Olmayan müşteri ID'si filtre olduğu için 404 değil boş liste döner.
        var serviceOrders = await _serviceOrderService.GetAllAsync(
            status,
            customerId,
            cancellationToken);

        return Ok(serviceOrders);
    }

    [HttpGet("my")]
    [Authorize(Roles = "Technician")]
    public async Task<ActionResult<IReadOnlyList<ServiceOrderListItemResponse>>> GetMy(
        CancellationToken cancellationToken)
    {
        if (!TryGetCurrentUserId(out var currentUserId))
        {
            _logger.LogWarning("Access token does not contain a valid subject claim.");
            return Unauthorized();
        }

        var serviceOrders = await _serviceOrderService.GetActiveByTechnicianAsync(
            currentUserId,
            cancellationToken);

        return Ok(serviceOrders);
    }

    [HttpGet("{serviceOrderId:guid}")]
    public async Task<ActionResult<ServiceOrderResponse>> GetById(
        Guid serviceOrderId,
        CancellationToken cancellationToken)
    {
        var serviceOrder = await _serviceOrderService.GetByIdAsync(
            serviceOrderId,
            cancellationToken);

        if (serviceOrder is null)
        {
            return NotFound();
        }

        return Ok(serviceOrder);
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Receptionist")]
    public async Task<ActionResult<ServiceOrderResponse>> Create(
        CreateServiceOrderRequest request,
        CancellationToken cancellationToken)
    {
        // Kullanıcı kimliği istemciden değil, doğrulanmış token'dan alınır.
        if (!TryGetCurrentUserId(out var currentUserId))
        {
            _logger.LogWarning("Access token does not contain a valid subject claim.");
            return Unauthorized();
        }

        var createdServiceOrder = await _serviceOrderService.CreateAsync(
            request,
            currentUserId,
            cancellationToken);

        if (createdServiceOrder is null)
        {
            _logger.LogWarning(
                "Customer {CustomerId} not found while creating a service order.",
                request.CustomerId);

            return Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Customer not found.",
                detail: $"Customer {request.CustomerId} not found.");
        }

        return CreatedAtAction(
            nameof(GetById),
            new { serviceOrderId = createdServiceOrder.ServiceOrderId },
            createdServiceOrder);
    }

    [HttpPatch("{serviceOrderId:guid}/status")]
    public async Task<ActionResult<ServiceOrderResponse>> ChangeStatus(
        Guid serviceOrderId,
        ChangeServiceStatusRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetCurrentUserId(out var currentUserId))
        {
            _logger.LogWarning("Access token does not contain a valid subject claim.");
            return Unauthorized();
        }

        // Admin ve Receptionist her servisin durumunu değiştirebilir;
        // diğerleri (Technician) yalnızca kendisine atanmış servisi.
        var canChangeAnyServiceOrder =
            User.IsInRole("Admin") || User.IsInRole("Receptionist");

        // Kural ihlalleri (403, 409) exception olarak fırlar ve
        // ApiExceptionHandler tarafından ProblemDetails'e çevrilir.
        var updatedServiceOrder = await _serviceOrderService.ChangeStatusAsync(
            serviceOrderId,
            request,
            currentUserId,
            canChangeAnyServiceOrder,
            cancellationToken);

        if (updatedServiceOrder is null)
        {
            return NotFound();
        }

        return Ok(updatedServiceOrder);
    }

    [HttpPost("{serviceOrderId:guid}/assignments")]
    [Authorize(Roles = "Admin,Receptionist")]
    public async Task<ActionResult<ServiceOrderResponse>> AssignTechnician(
        Guid serviceOrderId,
        AssignTechnicianRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetCurrentUserId(out var currentUserId))
        {
            _logger.LogWarning("Access token does not contain a valid subject claim.");
            return Unauthorized();
        }

        // Geçersiz teknisyen (400) ve kural ihlali (409) ApiExceptionHandler'da işlenir.
        var updatedServiceOrder = await _serviceOrderService.AssignTechnicianAsync(
            serviceOrderId,
            request,
            currentUserId,
            cancellationToken);

        if (updatedServiceOrder is null)
        {
            return NotFound();
        }

        return Ok(updatedServiceOrder);
    }

    private bool TryGetCurrentUserId(out Guid userId)
    {
        var subject = User.FindFirst(Claims.Subject)?.Value;

        return Guid.TryParse(subject, out userId);
    }
}