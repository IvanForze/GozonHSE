using System.ComponentModel.DataAnnotations;

namespace OrderService.DTOs
{
    public class CreateOrderRequest
    {
        [Required]
        public Guid UserId { get; set; }

        [Range(0.01, 100000000, ErrorMessage = "Сумма заказа должна быть от 0.01 до 100,000,000")]
        public decimal Amount { get; set; }
    }
}
