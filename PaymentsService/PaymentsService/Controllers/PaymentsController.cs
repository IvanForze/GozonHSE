using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PaymentsService.DTOs;
using PaymentsService.Services;

namespace PaymentsService.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PaymentsController : ControllerBase
    {
        private readonly IPaymentService _paymentService;

        public PaymentsController(IPaymentService paymentService)
        {
            _paymentService = paymentService;
        }

        [HttpPost("account")]
        public async Task<IActionResult> CreateAccount([FromBody] CreateAccountRequest request)
        {
            try
            {
                var account = await _paymentService.CreateAccountAsync(request);
                return Ok(new { accountId = account.Id, balance = account.Balance });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        [HttpPost("deposit")]
        public async Task<IActionResult> Deposit([FromBody] DepositRequest request)
        {
            try
            {
                var newBalance = await _paymentService.DepositAsync(request);
                return Ok(new { newBalance });
            }
            catch (KeyNotFoundException)
            {
                return NotFound("Account not found");
            }
            catch (DbUpdateConcurrencyException)
            {
                return Conflict("Concurrency conflict. Please try again.");
            }
        }

        [HttpGet("{userId}")]
        public async Task<IActionResult> GetBalance(Guid userId)
        {
            var account = await _paymentService.GetAccountByUserIdAsync(userId);

            if (account == null)
                return NotFound("Account not found");

            return Ok(new { userId = account.UserId, balance = account.Balance });
        }
    }
}
