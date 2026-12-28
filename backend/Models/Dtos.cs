namespace BizManager.Api.Models;

public class AppSettingsDto
{
    public string CompanyName { get; set; } = "BizManager Studio";
    public string CompanyAddress { get; set; } = "Levent, Büyükdere Cad. No:128, İstanbul";
    public string TaxNumber { get; set; } = "TR 123 456 7890";
    public string Currency { get; set; } = "TRY";
    public string Theme { get; set; } = "dark";
}

public class LoginRequest
{
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class RegisterRequest
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string Role { get; set; } = "member";
}

public class CreateUserRequest
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string Role { get; set; } = "member";
}

public class ChangePasswordRequest
{
    public string CurrentPassword { get; set; } = string.Empty;
    public string NewPassword { get; set; } = string.Empty;
}

public class UserPublicDto
{
    public long Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = "member";
    public string ApprovalStatus { get; set; } = "Approved";
    public string CreatedAt { get; set; } = string.Empty;
}

public class UpdateRoleRequest
{
    public string Role { get; set; } = "member";
}

public class BootstrapPayload
{
    public AppSettingsDto? Settings { get; set; }
    public List<Customer>? Customers { get; set; }
    public List<CustomerNote>? CustomerNotes { get; set; }
    public List<Project>? Projects { get; set; }
    public List<TaskItem>? Tasks { get; set; }
    public List<TransactionRecord>? Transactions { get; set; }
    public List<RecurringExpense>? RecurringExpenses { get; set; }
    public List<Invoice>? Invoices { get; set; }
    public List<Creator>? Creators { get; set; }
    public List<Campaign>? Campaigns { get; set; }
}
