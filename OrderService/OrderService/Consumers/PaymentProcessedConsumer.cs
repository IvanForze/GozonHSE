using MassTransit;

public class PaymentProcessedConsumer : IConsumer<Contracts.IPaymentProcessedEvent>
{
    private readonly OrderDbContext _context;

    public PaymentProcessedConsumer(OrderDbContext context)
    {
        _context = context;
    }

    public async Task Consume(ConsumeContext<Contracts.IPaymentProcessedEvent> context)
    {
        var msg = context.Message;
        var order = await _context.Orders.FindAsync(msg.OrderId);

        if (order != null && order.Status == OrderStatus.New)
        {
            order.Status = msg.IsSuccess ? OrderStatus.Finished : OrderStatus.Cancelled;
            await _context.SaveChangesAsync();
        }
    }
}
