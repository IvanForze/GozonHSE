using PaymentsService.DTOs;

namespace PaymentsService.Services
{
    public interface IPaymentService
    {
        Task<Account> CreateAccountAsync(CreateAccountRequest request);

        Task<decimal> DepositAsync(DepositRequest request);

        Task<Account?> GetAccountByUserIdAsync(Guid userId);
    }
}
