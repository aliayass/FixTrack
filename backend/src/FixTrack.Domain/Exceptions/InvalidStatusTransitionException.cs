using FixTrack.Domain.Enums;

namespace FixTrack.Domain.Exceptions;

public class InvalidStatusTransitionException : Exception
{
    public InvalidStatusTransitionException(ServiceStatus currentStatus, ServiceStatus newStatus)
        : base($"Service status cannot change from {currentStatus} to {newStatus}.")
    {
    }
}