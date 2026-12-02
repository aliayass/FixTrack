namespace FixTrack.Application.Exceptions;

public class ServiceOrderAccessDeniedException : Exception
{
    public ServiceOrderAccessDeniedException(Guid serviceOrderId)
        : base($"You are not assigned to service order {serviceOrderId}.")
    {
    }
}