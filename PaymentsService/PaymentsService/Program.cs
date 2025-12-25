using MassTransit;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

var connString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<PaymentDbContext>(ops => ops.UseNpgsql(connString));

builder.Services.AddScoped<PaymentsService.Services.IPaymentService, PaymentsService.Services.PaymentService>();

builder.Services.AddMassTransit(x =>
{
    x.AddConsumer<OrderCreatedConsumer>();

    x.AddEntityFrameworkOutbox<PaymentDbContext>(o =>
    {
        o.UsePostgres();
        o.UseBusOutbox();
        o.DuplicateDetectionWindow = TimeSpan.FromMinutes(30);
    });

    x.UsingRabbitMq((context, cfg) =>
    {
        cfg.Host(Environment.GetEnvironmentVariable("RabbitMq__Host") ?? "localhost");
        
        cfg.UseMessageRetry(r => r.Interval(5, TimeSpan.FromSeconds(1)));
        
        cfg.ConfigureEndpoints(context);
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddRouting(options => options.LowercaseUrls = true);

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<PaymentDbContext>();
    try
    {
        db.Database.EnsureCreated();
    }
    catch (Npgsql.PostgresException ex) when (ex.SqlState == "42P07")
    {
        Console.WriteLine("Database already initialized by another instance.");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Database initialization failed: {ex.Message}");
        throw;
    }

    if (!db.Accounts.Any())
    {
        db.Accounts.Add(new Account { Id = Guid.NewGuid(), UserId = Guid.Parse("00000000-0000-0000-0000-000000000001"), Balance = 1000 });
        db.SaveChanges();
    }
}

app.UseSwagger();
app.UseSwaggerUI();
app.MapControllers();
app.Run();
