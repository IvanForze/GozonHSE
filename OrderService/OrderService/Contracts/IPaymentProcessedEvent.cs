namespace Contracts
{
    public interface IPaymentProcessedEvent
    {
        Guid OrderId { get; }
        Guid UserId { get; }
        bool IsSuccess { get; }
        string Reason { get; }
    }
}
