using System.ComponentModel.DataAnnotations;

namespace PaymentsService.DTOs
{
    public class CreateAccountRequest
    {
        [Required(ErrorMessage = "ID пользователя обязателен")]
        public Guid UserId { get; set; }
    }
}
