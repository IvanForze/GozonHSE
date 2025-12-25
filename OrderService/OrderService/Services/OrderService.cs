using MassTransit;
using Microsoft.EntityFrameworkCore;
using OrderService.DTOs;

namespace OrderService.Services
{
    public class OrderService : IOrderService
    {
        private readonly OrderDbContext _context;
        private readonly IPublishEndpoint _publishEndpoint;

        public OrderService(OrderDbContext context, IPublishEndpoint publishEndpoint)
        {
            _context = context;
            _publishEndpoint = publishEndpoint;
        }

        public async Task<Order> CreateOrderAsync(CreateOrderRequest request, CancellationToken ct)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync(ct);

            try
            {
                var order = new Order
                {
                    Id = Guid.NewGuid(),
                    UserId = request.UserId,
                    Amount = request.Amount,
                    Status = OrderStatus.New
                };

                _context.Orders.Add(order);
                await _context.SaveChangesAsync(ct);

                await _publishEndpoint.Publish<Contracts.IOrderCreatedEvent>(new
                {
                    OrderId = order.Id,
                    UserId = order.UserId,
                    Amount = order.Amount
                }, ct);

                await _context.SaveChangesAsync(ct);
                await transaction.CommitAsync(ct);

                return order;
            }
            catch
            {
                await transaction.RollbackAsync(ct);
                throw;
            }
        }

        public async Task<Order?> GetOrderByIdAsync(Guid orderId)
        {
            return await _context.Orders
                .AsNoTracking()
                .FirstOrDefaultAsync(o => o.Id == orderId);
        }

        public async Task<List<Order>> GetOrdersByUserIdAsync(Guid userId)
        {
            return await _context.Orders
                .AsNoTracking()
                .Where(o => o.UserId == userId)
                .OrderByDescending(o => o.Id)
                .ToListAsync();
        }
    }
}
