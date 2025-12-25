namespace Contracts
{
    public interface IOrderCreatedEvent
    {
        Guid OrderId { get; }
        Guid UserId { get; }
        decimal Amount { get; }
    }
}