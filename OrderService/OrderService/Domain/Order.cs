public enum OrderStatus
{
    New = 1,
    Finished = 2,
    Cancelled = 3
}

public class Order
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public decimal Amount { get; set; }
    public OrderStatus Status { get; set; }
}
