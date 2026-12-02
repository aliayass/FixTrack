namespace FixTrack.Application.Exceptions;

public class InvalidTechnicianException : Exception
{
    public InvalidTechnicianException(Guid userId)
        : base($"User {userId} is not a technician.")
    {
    }
}