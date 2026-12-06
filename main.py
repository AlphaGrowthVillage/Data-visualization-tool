import csv
import random

MONTHS = ["January", "February", "March", "April", "May", "June",
          "July", "August", "September", "October", "November", "December"]

DEFAULT_MIN = 10
DEFAULT_MAX = 5000


def monthly_random_finances(min_value, max_value):
    """Return a list of dicts with random income/expense for each month."""
    data = []
    for month in MONTHS:
        income = random.randint(min_value, max_value)   # both ends included
        expense = random.randint(min_value, max_value)
        data.append({
            "month": month,
            "income": income,
            "expense": expense,
            "savings": income - expense,
        })
    return data


def read_whole_number(prompt, default):
    """Ask until the user enters a non-negative whole number (Enter = default)."""
    while True:
        text = input(f"{prompt} [default {default}]: ").strip()
        if text == "":
            return default
        try:
            number = int(text)
        except ValueError:
            print("  Invalid input: please enter a whole number (e.g. 250).")
            continue
        if number < 0:
            print("  Invalid input: the number cannot be negative.")
            continue
        return number


def ask_range():
    """Ask for min and max until they are valid and min <= max."""
    while True:
        min_value = read_whole_number("Minimum value", DEFAULT_MIN)
        max_value = read_whole_number("Maximum value", DEFAULT_MAX)
        if min_value > max_value:
            print(f"  Invalid range: minimum ({min_value}) is higher than "
                  f"maximum ({max_value}). Please try again.")
            continue
        return min_value, max_value


def usd(amount):
    """Format a number as USD, e.g. $1,234 or -$56."""
    sign = "-" if amount < 0 else ""
    return f"{sign}${abs(amount):,}"


def print_table(data):
    """Print the monthly data as an aligned table."""
    header = f"{'Month':<12}{'Income':>12}{'Expense':>12}{'Savings':>12}"
    print("\n" + header)
    print("-" * len(header))
    for row in data:
        print(f"{row['month']:<12}{usd(row['income']):>12}"
              f"{usd(row['expense']):>12}{usd(row['savings']):>12}")
    print("-" * len(header))


def print_summary(data):
    """Print totals and the best/worst savings months."""
    total_income = sum(r["income"] for r in data)
    total_expense = sum(r["expense"] for r in data)
    total_savings = sum(r["savings"] for r in data)
    best = max(data, key=lambda r: r["savings"])
    worst = min(data, key=lambda r: r["savings"])

    print(f"Total income : {usd(total_income)}")
    print(f"Total expense: {usd(total_expense)}")
    print(f"Total savings: {usd(total_savings)}")
    print(f"Highest savings: {best['month']} ({usd(best['savings'])})")
    print(f"Lowest savings : {worst['month']} ({usd(worst['savings'])})")


def save_csv(data, filename="finances.csv"):
    """Write the monthly data to a CSV file."""
    with open(filename, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["month", "income", "expense", "savings"])
        writer.writeheader()
        writer.writerows(data)
    print(f"\nSaved data to {filename}")


def main():
    min_value, max_value = ask_range()
    data = monthly_random_finances(min_value, max_value)
    print_table(data)
    print_summary(data)
    save_csv(data)


if __name__ == "__main__":
    main()
