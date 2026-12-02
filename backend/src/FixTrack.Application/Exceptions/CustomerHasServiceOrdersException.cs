namespace FixTrack.Application.Exceptions;

public class CustomerHasServiceOrdersException : Exception
{
    public CustomerHasServiceOrdersException(Guid customerId)
        : base($"Customer {customerId} has service orders and cannot be deleted.")
    {
    }
}
