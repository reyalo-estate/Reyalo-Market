# Reyalo Market • Business tools

## Scope

The storefront still accepts WhatsApp enquiries and customer UPI orders. Super Admin checks actual bank credit and records vendor transfers manually. Referral awards, gifts, club credits, withdrawals, simulated tax and spending are test entries. They never create a bank transfer, change a live UPI amount or ship a gift. Product pricing, stock, vendor commission, account suspension, return decisions and delivery dates affect actual operations when deployed.

## Super Admin

1. Sign in and open **Business** at `/admin?section=business`. The public demo cannot edit data.
2. In **Plan**, check first and repeat percentages, club and gift contributions, BV conversion, cash share, return days, minimums, simulated tax, clubs and gifts. The remaining percentage goes to repurchase. Club shares must total 100%. Existing products have zero BV until configured. Existing customers can opt in under Refer.
3. In **Pricing**, select a product, enter its MRP, discount and BV, review the selling price and margin, and save. Approve the listing separately in **Reviews**. For a public approved listing, set the featured text or clear it. Check vendor edits before approving again.
4. Verify UTR and bank credit under **Payments**. Vendors enter courier and tracking details under **Orders**. Once all packages arrive, choose **Business → Orders → Mark delivered**. The return window starts here. Only mark delivered after actual delivery.
5. For a return, inspect evidence and quantities. Accept only after receiving inventory back. Acceptance adds stock once. Send the actual refund separately, then record the amount, mode and reference. Reconcile prior vendor overpayments in Payments. The refund tool records a full refund for each returned unit. It does not send money. One accepted return request per order is supported.
6. Confirm the order after the window ends. Review older orders for that customer first. The first retained verified order earns the first-sale rate, later orders the repeat rate. Only the direct sponsor earns referral credit. Fully returned orders do not qualify. Orders placed before activation have no historical BV. All cash ledger amounts use paise internally.
7. **Clubs** uses the month of confirmation in India. Select a completed month, review unique active buyers, BV, pools and members, then close once. This action is manual. It uses the tier and cash split settings at closure. Each member receives only the highest qualifying tier. Empty pools stay unallocated by default. Enable redistribution in Plan to divide the fund across occupied clubs in proportion to their configured shares. Rounding remainders stay unallocated. Gift contributions are tracked separately. No automatic redistribution.
8. **Requests** shows test withdrawals, gift reservations and repurchase simulations. Rejection releases the held amount. Approval acknowledges the simulated debit. Never enter a bank password, PIN, OTP or real transfer for a simulated request. Use **Reports** for exports, daily sales by confirmation date and operating cost estimates. These estimates are not tax returns. Points in raw CSV exports are scaled by 100,000,000.
9. **Review** flags inconsistent amounts and unusual submission counts. Investigate before using **Members → Freeze**. Freezing invalidates sessions. **Audit** displays the latest 200 business actions. **Support** handles customer and vendor tickets. **Alerts** sends manual updates to all customers or previous buyers of one product.
10. **Security** shows recent successful logins. To enable authenticator 2FA, enter the admin password, generate a QR, scan and back up the authenticator, enter its 6-digit code and confirm. Enabling and disabling signs out every device. Keep JWT_SECRET stable and securely backed up. Changing it invalidates sessions and affects encrypted authenticator keys. There is no SMS recovery.

## Customer

- Sign up with a mobile number and password. Customers who want referral previews can declare age 18+ and enter a direct sponsor code. A referral URL prefills it for the current tab. Existing accounts can opt into sharing in **My rewards → Refer**. No sponsor change after registration. Age is self-declared.
- Share a link, QR or downloadable poster. Visits are approximate. Names are masked on referral order summaries. The **Overview** month selector shows confirmed activity and estimated pending earnings.
- **Returns** contains order receipts, reorder controls, and quantity-based return requests with optional photos. Print a receipt or ledger using the browser's Save as PDF destination. It is not a statutory tax invoice.
- **Wallet** shows both preview balances and their ledger. A withdrawal requires a minimum amount and sufficient cash. A one-product spending simulation shows the remaining UPI amount without creating a real checkout. **Gifts** reserves earned whole points. One request of each type can be pending at a time.
- **Addresses** stores up to ten delivery addresses. Choose a saved address at checkout. **Alerts** shows recent updates. **Support** opens tickets. **Security** lists logins and can log out all devices.
- The footer has dark mode, key Hindi/English labels, and an install button when offered by the browser. On supported phones the browser menu also offers Add to Home Screen. Orders require connectivity. Product pages offer comparison of three recently viewed items and a local recent list.

## Operations

- MongoDB must support transactions. Use an Atlas cluster or replica set. Keep production and test resources separate. No paid SMS, KYC or payout provider is configured.
- Browser push is optional. For a fresh setup, run `node scripts/push-keys.mjs --local` once. It writes ignored files. Keep the same NEXT_PUBLIC_VAPID_KEY, VAPID_PRIVATE_KEY and VAPID_CONTACT across deployments. Copy values privately to the host before building. Never commit key files. A visitor must opt in under Alerts. In-app updates work without push.
- Run `node --env-file=.env scripts/backup.mjs` with MongoDB Database Tools installed for a manual compressed archive in your user home folder. Store the archive encrypted and restrict access. The script does not upload backups. Verify restores in a separate database.
- Run `node --experimental-test-module-mocks --test tests/*.test.mjs` and `npm run build` before publishing. Business settings should first be exercised with dummy accounts. A production real-money rewards system needs separate operating, legal, accounting and privacy review.
