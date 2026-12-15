export default function VendorFields({user={},hidePhone=false}) {
  return <>
    <label>Public store name<input name="storeName" required maxLength={80} defaultValue={user.storeName} autoComplete="organization" placeholder="Your business name"/></label>
    {!hidePhone&&<label>Mobile number<input name="phone" type="tel" required defaultValue={user.phone} autoComplete="tel" placeholder="10-digit mobile number"/></label>}
    <label>Business address<input name="address" required defaultValue={user.address} maxLength={400} autoComplete="street-address" placeholder="Building, street and locality"/></label>
    <label>City<input name="city" required maxLength={80} defaultValue={user.city} autoComplete="address-level2"/></label>
    <label>State<input name="state" required maxLength={80} defaultValue={user.state} autoComplete="address-level1"/></label>
    <label>Postal PIN code<input name="pinCode" inputMode="numeric" required maxLength={6} pattern="[1-9][0-9]{5}" defaultValue={user.pinCode} autoComplete="postal-code"/></label>
    <label>Business UPI ID<input name="upiId" required maxLength={100} defaultValue={user.upiId} autoCapitalize="none" spellCheck={false} placeholder="store@bank"/>
      <small>Enter your UPI ID only. Never enter a UPI PIN or OTP.</small>
    </label>
    <small style={{gridColumn:"1/-1"}}>Customers pay your UPI account directly. You pay Reyalo Market a 5% commission on each verified sale.</small>
  </>;
}
