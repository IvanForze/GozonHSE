using Contracts;
using MassTransit;
using Microsoft.AspNetCore.SignalR;
using NotificationService.Hubs;

namespace NotificationService.Consumers
{
    public enum OrderStatus { New = 1, Finished = 2, Cancelled = 3 }

    public class PaymentNotificationConsumer : IConsumer<IPaymentProcessedEvent>
    {
        private readonly IHubContext<NotificationHub> _hubContext;
        private readonly ILogger<PaymentNotificationConsumer> _logger;

        public PaymentNotificationConsumer(
            IHubContext<NotificationHub> hubContext,
            ILogger<PaymentNotificationConsumer> logger)
        {
            _hubContext = hubContext;
            _logger = logger;
        }

        public async Task Consume(ConsumeContext<IPaymentProcessedEvent> context)
        {
            _logger.LogInformation("Обработка события оплаты. OrderId: {OrderId}, Success: {IsSuccess}",
                context.Message.OrderId, context.Message.IsSuccess);

            var userId = context.Message.UserId.ToString();


            var textMessage = context.Message.IsSuccess
                ? $"Заказ {context.Message.OrderId} успешно оплачен!"
                : $"Ошибка оплаты заказа {context.Message.OrderId}: {context.Message.Reason}";

            var status = context.Message.IsSuccess ? OrderStatus.Finished : OrderStatus.Cancelled;

            var notificationData = new
            {
                OrderId = context.Message.OrderId,
                Status = (int)status,
                Message = textMessage,
                Timestamp = DateTime.UtcNow
            };

            try
            {
                await _hubContext.Clients.Group(userId).SendAsync("ReceiveNotification", notificationData);
                _logger.LogInformation("Уведомление отправлено: {Status}", status);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Ошибка отправки SignalR");
                throw;
            }
        }
    }
}
