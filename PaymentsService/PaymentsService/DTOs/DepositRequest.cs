using System.ComponentModel.DataAnnotations;

namespace PaymentsService.DTOs
{
    public class DepositRequest
    {
        [Required]
        public Guid UserId { get; set; }

        [Range(0.01, 100000000, ErrorMessage = "Сумма пополнения должна быть от 0.01 до 100,000,000")]
        public decimal Amount { get; set; }
    }
}
