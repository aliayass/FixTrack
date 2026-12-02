using FixTrack.Application.Exceptions;
using FixTrack.Domain.Exceptions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace FixTrack.API.ErrorHandling;

/// <summary>
/// Uygulamadan fırlatılan exception'ları tek bir yerde HTTP cevabına
/// (ProblemDetails) çevirir. Controller'larda try/catch gerekmez.
/// </summary>
public sealed class ApiExceptionHandler : IExceptionHandler
{
    private readonly IProblemDetailsService _problemDetailsService;
    private readonly ILogger<ApiExceptionHandler> _logger;

    public ApiExceptionHandler(
        IProblemDetailsService problemDetailsService,
        ILogger<ApiExceptionHandler> logger)
    {
        _problemDetailsService = problemDetailsService;
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var (statusCode, title) = exception switch
        {
            InvalidTechnicianException =>
                (StatusCodes.Status400BadRequest, "Invalid technician."),

            ServiceOrderAccessDeniedException =>
                (StatusCodes.Status403Forbidden, "Access denied."),

            InvalidStatusTransitionException =>
                (StatusCodes.Status409Conflict, "Invalid status transition."),

            InvalidAssignmentException =>
                (StatusCodes.Status409Conflict, "Invalid assignment."),

            CustomerHasServiceOrdersException =>
                (StatusCodes.Status409Conflict, "Customer cannot be deleted."),

            _ =>
                (StatusCodes.Status500InternalServerError, "An unexpected error occurred.")
        };

        var isUnexpected = statusCode == StatusCodes.Status500InternalServerError;

        if (isUnexpected)
        {
            // Beklenmeyen hatanın tüm detayı sadece log'a yazılır.
            _logger.LogError(exception, "Unhandled exception while processing the request.");
        }

        httpContext.Response.StatusCode = statusCode;

        return await _problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = statusCode,
                Title = title,
                // İş kuralı mesajları istemciye gösterilir; beklenmeyen hataların
                // mesajı iç detay içerebileceği için gösterilmez.
                Detail = isUnexpected ? null : exception.Message
            }
        });
    }
}
