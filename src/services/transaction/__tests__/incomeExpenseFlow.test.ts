import { resolveOrCreateCategoryId } from "../transaction.service";
import type { BackendCategoryRef } from "../transaction.types";

describe("Income & Expense Category Resolution", () => {
  it("matches category by name AND compatible kind without cross-matching expense/income", async () => {
    const categories: BackendCategoryRef[] = [
      { _id: "cat-exp-other", name: "Bonus", icon: "gift", kind: "expense" },
      { _id: "cat-inc-bonus", name: "Bonus", icon: "award", kind: "income" },
      { _id: "cat-inc-salary", name: "Salary", icon: "briefcase", kind: "income" },
      { _id: "cat-exp-food", name: "Food", icon: "utensils", kind: "expense" },
    ];

    const incomeBonus = await resolveOrCreateCategoryId("Bonus", "income", categories);
    expect(incomeBonus.categoryId).toBe("cat-inc-bonus");

    const expenseBonus = await resolveOrCreateCategoryId("Bonus", "expense", categories);
    expect(expenseBonus.categoryId).toBe("cat-exp-other");

    const salary = await resolveOrCreateCategoryId("Salary", "income", categories);
    expect(salary.categoryId).toBe("cat-inc-salary");

    const food = await resolveOrCreateCategoryId("Food", "expense", categories);
    expect(food.categoryId).toBe("cat-exp-food");
  });
});
