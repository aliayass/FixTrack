namespace FixTrack.Domain.Exceptions;

public class InvalidAssignmentException : Exception
{
    public InvalidAssignmentException(string message)
        : base(message)
    {
    }
}