using System.ComponentModel.DataAnnotations;

public class Account
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public decimal Balance { get; set; }

    [ConcurrencyCheck]
    public int Version { get; set; }
}
