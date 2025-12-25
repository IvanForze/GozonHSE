using Microsoft.EntityFrameworkCore;
using PaymentsService.DTOs;

namespace PaymentsService.Services
{
    public class PaymentService : IPaymentService
    {
        private readonly PaymentDbContext _context;

        public PaymentService(PaymentDbContext context)
        {
            _context = context;
        }

        public async Task<Account> CreateAccountAsync(CreateAccountRequest request)
        {
            var existing = await _context.Accounts.FirstOrDefaultAsync(a => a.UserId == request.UserId);

            if (existing != null)
            {
                throw new InvalidOperationException("Account already exists");
            }

            var account = new Account
            {
                Id = Guid.NewGuid(),
                UserId = request.UserId,
                Balance = 0,
                Version = 0
            };

            _context.Accounts.Add(account);
            await _context.SaveChangesAsync();

            return account;
        }

        public async Task<decimal> DepositAsync(DepositRequest request)
        {
            var account = await _context.Accounts.FirstOrDefaultAsync(a => a.UserId == request.UserId);

            if (account == null)
            {
                throw new KeyNotFoundException("Account not found");
            }

            account.Balance += request.Amount;
            account.Version++;

            await _context.SaveChangesAsync();

            return account.Balance;
        }

        public async Task<Account?> GetAccountByUserIdAsync(Guid userId)
        {
            return await _context.Accounts.AsNoTracking()
                .FirstOrDefaultAsync(a => a.UserId == userId);
        }
    }
}
