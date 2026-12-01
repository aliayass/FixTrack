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
    CancellationToken cancellationToken)
    {
        if (status.HasValue && !Enum.IsDefined(status.Value))
        {
            return BadRequest($"Invalid status value: {(int)status.Value}.");
        }

        var serviceOrders = await _serviceOrderService.GetAllAsync(
            status,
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
        var subject = User.FindFirst(Claims.Subject)?.Value;

        if (!Guid.TryParse(subject, out var currentUserId))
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

            return NotFound($"Customer {request.CustomerId} not found.");
        }

        return CreatedAtAction(
            nameof(GetById),
            new { serviceOrderId = createdServiceOrder.ServiceOrderId },
            createdServiceOrder);
    }
}