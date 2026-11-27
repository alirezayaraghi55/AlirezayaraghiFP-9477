import * as Popover from "@radix-ui/react-popover";
import { Layers, ShieldCheck } from "lucide-react";
import { money } from "./controls";
import { SAVINGS_NOTE, savingsAllocation, type SavingsAccount } from "../../lib/savings-allocation";

const accounts: Record<SavingsAccount, { color: string; why: string }> = {
  RRSP: {
    color: "#0B2545",
    why: "Your income is in a higher tax bracket, so RRSP contributions give you a bigger tax refund now, and you'll likely withdraw at a lower tax rate in retirement.",
  },
  TFSA: {
    color: "#3B82F6",
    why: "Growth and withdrawals are tax-free, and TFSA withdrawals don't count as income, so they won't reduce your OAS or GIS in retirement.",
  },
  "Non-registered": {
    color: "#7DD3FC",
    why: "Use this once your RRSP and TFSA room is full. Growth is taxable, but you can access the money at any time.",
  },
};

export function SavingsBuckets({ people }: { people: { income: number; monthly: number }[] }) {
  return (
    <div className="tool-card savings-buckets" data-pdf>
      <div className="bucket-heading">
        <span className="tool-icon">
          <Layers size={20} />
        </span>
        <div>
          <span className="tools-kicker">AN EDUCATIONAL ACCOUNT SPLIT</span>
          <h3>A common way to split your savings</h3>
        </div>
      </div>
      {people.map((person, index) => {
        const { monthly, amounts } = savingsAllocation(person.income, person.monthly);
        const name = index === 0 ? "You" : "Your spouse";
        return (
          <section className="bucket-person" key={name} aria-label={`${name} savings split`}>
            <div className="bucket-person-title">
              <strong>{name}</strong>
              <span>{money(monthly)}/month</span>
            </div>
            <div className="bucket-bar" aria-hidden="true">
              {amounts.map((a) => (
                <span
                  key={a.account}
                  style={{
                    width: `${monthly > 0 ? (a.amount / monthly) * 100 : 0}%`,
                    background: accounts[a.account].color,
                  }}
                />
              ))}
            </div>
            <ol className="bucket-ranking">
              {amounts.map((a, rank) => (
                <li key={a.account}>
                  <span className="bucket-rank">{["1st", "2nd", "3rd"][rank]}</span>
                  <span className="bucket-account">
                    <i style={{ background: accounts[a.account].color }} />
                    {a.account}
                  </span>
                  <strong>
                    {money(a.displayed)}
                    <small>/mo</small>
                  </strong>
                  <Popover.Root>
                    <Popover.Trigger asChild>
                      <button
                        type="button"
                        className="bucket-why"
                        aria-label={`Why ${a.account} for ${name.toLowerCase()}?`}
                        data-pdf-skip
                      >
                        Why?
                      </button>
                    </Popover.Trigger>
                    <Popover.Portal>
                      <Popover.Content
                        className="tools-popover"
                        sideOffset={8}
                        collisionPadding={16}
                      >
                        <p>
                          {a.account === "RRSP" && person.income < 58000
                            ? "RRSP contributions may reduce taxable income today; this illustration puts TFSA first at lower incomes. RRSP withdrawals count as income in retirement."
                            : accounts[a.account].why}
                        </p>
                        <Popover.Arrow fill="white" />
                      </Popover.Content>
                    </Popover.Portal>
                  </Popover.Root>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
      <p className="bucket-assumption">
        Illustrates new annual room using 18% of the income entered (RRSP, capped at $33,810) and
        $7,000 for TFSA. It does not account for pension adjustments, carry-forward room or
        contributions already made. This split does not change your retirement projection.
      </p>
      <div className="bucket-note">
        <ShieldCheck size={18} />
        <p>{SAVINGS_NOTE}</p>
      </div>
    </div>
  );
}
