"use client";

// One customer: order stats, reward points (balance, pending, expiring,
// tier), the full points history, and a manual add/deduct form. The API does
// the work (apps/api/src/services/rewards.ts → adjustPoints): added points
// expire a year from today like any purchase, and a deduction comes out of
// the soonest-expiring points and can't take the balance below zero.

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../../../../lib/api";
import type { Customer, CustomerRewards, CustomerRewardTransaction } from "../../../../lib/types";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const pts = (n: number) => n.toLocaleString("en-IN");
const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-IN") : "—");
const dayTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

const TYPE_LABELS: Record<string, string> = {
  earned_order: "Purchase",
  earn_reversed: "Reversed",
  redeemed: "Gift",
  redemption_reversed: "Gift returned",
  referral_bonus: "Referral",
  signup_bonus: "Signup",
  expired: "Expired",
  admin_adjustment: "Manual",
};

function statusPill(t: CustomerRewardTransaction) {
  switch (t.status) {
    case "pending":
      return <span className="pill pill-warning">Pending</span>;
    case "available":
      return <span className="pill pill-active">Available</span>;
    case "spent":
      return <span className="pill pill-inactive">Spent</span>;
    case "expired":
      return <span className="pill pill-inactive">Expired</span>;
    case "void":
      return <span className="pill pill-danger">Void</span>;
    default:
      return null;
  }
}

function historyMeta(t: CustomerRewardTransaction): string {
  return [
    t.order?.orderNumber && `Order ${t.order.orderNumber}`,
    t.adjustedBy && `By ${t.adjustedBy.name ?? "admin"}`,
    t.points > 0 && t.expiresAt && t.status !== "void" && `Expires ${day(t.expiresAt)}`,
    t.status === "available" && t.remaining !== undefined && t.remaining < t.points && `${pts(t.remaining)} left`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function AdjustForm({ balance, customerId, onDone }: { balance: number; customerId: string; onDone: () => void }) {
  const [direction, setDirection] = useState<"add" | "deduct">("add");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const n = Number(amount);
  const valid = Number.isInteger(n) && n > 0 && reason.trim().length >= 3 && (direction === "add" || n <= balance);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const points = direction === "add" ? n : -n;
    const verb = direction === "add" ? "Add" : "Deduct";
    if (!window.confirm(`${verb} ${pts(n)} points ${direction === "add" ? "to" : "from"} this customer?\n\nThe customer will see: "${reason.trim()}"`)) return;

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.post<{ balance: number }>(`/api/admin/customers/${customerId}/reward-adjustments`, {
        points,
        reason: reason.trim(),
      });
      setNotice(`Done. New balance: ${pts(res.balance)} points.`);
      setAmount("");
      setReason("");
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't adjust points");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>Adjust points</h2>
      <div className="form-grid">
        <label>
          Action
          <select value={direction} onChange={(e) => setDirection(e.target.value as "add" | "deduct")}>
            <option value="add">Add points</option>
            <option value="deduct">Deduct points</option>
          </select>
        </label>
        <label>
          Points
          <input
            type="number"
            min="1"
            step="1"
            max={direction === "deduct" ? balance : 100000}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </label>
      </div>
      <label style={{ marginTop: "0.75rem" }}>
        Reason (shown to the customer in their points history)
        <input
          value={reason}
          maxLength={200}
          onChange={(e) => setReason(e.target.value)}
          placeholder={direction === "add" ? "e.g. Goodwill points for the delayed delivery" : "e.g. Correction: points added twice"}
          required
        />
      </label>
      <p className="form-hint" style={{ marginTop: "0.5rem" }}>
        {direction === "add"
          ? "Added points can be spent right away and expire one year from today."
          : `Comes out of the points expiring soonest. Up to ${pts(balance)} available. Pending points can't be deducted.`}
      </p>
      {error && <p className="form-error">{error}</p>}
      {notice && <p className="form-hint">{notice}</p>}
      <div className="form-actions">
        <button type="submit" disabled={saving || !valid}>
          {saving ? "Saving…" : direction === "add" ? "Add points" : "Deduct points"}
        </button>
      </div>
    </form>
  );
}

export default function CustomerPage() {
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [rewards, setRewards] = useState<CustomerRewards | null>(null);
  const [rows, setRows] = useState<CustomerRewardTransaction[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const loadCustomer = useCallback(async () => {
    try {
      const res = await api.get<{ customer: Customer; rewards: CustomerRewards }>(`/api/admin/customers/${id}`);
      setCustomer(res.customer);
      setRewards(res.rewards);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load customer");
    }
  }, [id]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await api.get<{ transactions: CustomerRewardTransaction[]; pagination: { totalPages: number } }>(
        `/api/admin/customers/${id}/reward-transactions?page=${page}&limit=25`
      );
      setRows(res.transactions);
      setTotalPages(res.pagination.totalPages || 1);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load points history");
    }
  }, [id, page]);

  useEffect(() => {
    loadCustomer();
  }, [loadCustomer]);
  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const afterAdjust = () => {
    loadCustomer();
    if (page === 1) loadHistory();
    else setPage(1);
  };

  if (error && !customer) {
    return (
      <div>
        <Link href="/customers" className="link-button">
          ← Back to customers
        </Link>
        <p className="form-error">{error}</p>
      </div>
    );
  }
  if (!customer || !rewards) return <p className="result-count">Loading…</p>;

  const expiring = rewards.expiringSoon.reduce((n, b) => n + b.points, 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <Link href="/customers" className="link-button">
            ← Back to customers
          </Link>
          <h1>{customer.name || "—"}</h1>
          <div className="cell-sub">
            {customer.mobile}
            {customer.email ? ` · ${customer.email}` : ""} · signed up {day(customer.createdAt)}
          </div>
        </div>
        <div className="pill-group">
          <span className="pill pill-active">{rewards.membership.label}</span>
          {customer.mobile && (
            <Link className="button-link" href={`/orders?search=${encodeURIComponent(customer.mobile)}`}>
              Orders
            </Link>
          )}
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="customer-grid">
        <div className="panel">
          <h2>Reward points</h2>
          <div className="summary-row total" style={{ borderTop: 0, marginTop: 0, paddingTop: 0 }}>
            <span>Available</span>
            <span className="mono">{pts(rewards.balance)}</span>
          </div>
          <div className="summary-row">
            <span>Pending (orders not shipped)</span>
            <span className="mono">{pts(rewards.pending)}</span>
          </div>
          <div className="summary-row">
            <span>Expiring in {rewards.rules.expiringSoonDays} days</span>
            <span className="mono">{pts(expiring)}</span>
          </div>
          <div className="summary-row">
            <span>Tier</span>
            <span>
              {rewards.membership.label} · {rewards.membership.pointsPer1000} pts per ₹1,000
            </span>
          </div>
          <div className="summary-row">
            <span>Purchases, last 12 months</span>
            <span className="mono">{inr(rewards.membership.spend)}</span>
          </div>
          <div className="summary-row">
            <span>Paid orders (all time)</span>
            <span className="mono">
              {customer.orders} · {inr(customer.spent)}
            </span>
          </div>
        </div>

        <AdjustForm balance={rewards.balance} customerId={customer._id} onDone={afterAdjust} />
      </div>

      <div className="customer-history">
        <div className="panel">
          <h2>Points history</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Points</th>
                  <th>Balance</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t._id}>
                    <td>{dayTime(t.createdAt)}</td>
                    <td>
                      {TYPE_LABELS[t.type] ?? t.type} {statusPill(t)}
                    </td>
                    <td>
                      {t.description}
                      <div className="cell-sub">{historyMeta(t)}</div>
                    </td>
                    <td className="mono">
                      {t.points > 0 ? "+" : "−"}
                      {pts(Math.abs(t.points))}
                    </td>
                    <td className="mono">{pts(t.balance)}</td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="empty-row">
                      No points activity yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="pagination">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
