using Contracts;
using MassTransit;
using Microsoft.EntityFrameworkCore;

public class OrderCreatedConsumer : IConsumer<IOrderCreatedEvent>
{
    private readonly PaymentDbContext _context;
    private readonly IPublishEndpoint _publishEndpoint;

    public OrderCreatedConsumer(PaymentDbContext context, IPublishEndpoint publishEndpoint)
    {
        _context = context;
        _publishEndpoint = publishEndpoint;
    }

    public async Task Consume(ConsumeContext<IOrderCreatedEvent> context)
    {
        var msg = context.Message;
        var account = await _context.Accounts.FirstOrDefaultAsync(a => a.UserId == msg.UserId);

        if (account == null)
        {
            await _publishEndpoint.Publish<IPaymentProcessedEvent>(new
            {
                OrderId = msg.OrderId,
                UserId = msg.UserId,
                IsSuccess = false,
                Reason = "Account not found"
            });
            await _context.SaveChangesAsync();
            return;
        }

        try
        {
            if (account.Balance >= msg.Amount)
            {
                account.Balance -= msg.Amount;

                account.Version++;

                await _publishEndpoint.Publish<IPaymentProcessedEvent>(new
                {
                    OrderId = msg.OrderId,
                    UserId = msg.UserId,
                    IsSuccess = true,
                    Reason = "Success"
                });

                await _context.SaveChangesAsync();
            }
            else
            {
                await _publishEndpoint.Publish<IPaymentProcessedEvent>(new
                {
                    OrderId = msg.OrderId,
                    UserId = msg.UserId,
                    IsSuccess = false,
                    Reason = "Insufficient funds"
                });
                await _context.SaveChangesAsync();
            }
        }
        catch (DbUpdateConcurrencyException)
        {
            throw;
        }
    }
}
