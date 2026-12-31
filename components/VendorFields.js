
import {useText} from './Language';
export default function VendorFields({user={},hidePhone=false}) {
  const tr=useText();
  return <>
    <label>{tr("Public store name")}<input name="storeName" required maxLength={80} defaultValue={user.storeName} autoComplete="organization" placeholder={tr("Your business name")}/></label>
    {!hidePhone&&<label>{tr("Mobile number")}<input name="phone" type="tel" required defaultValue={user.phone} autoComplete="tel" placeholder={tr("10-digit mobile number")}/></label>}
    <label>{tr("Business address")}<input name="address" required defaultValue={user.address} maxLength={400} autoComplete="street-address" placeholder={tr("Building, street and locality")}/></label>
    <label>{tr("City")}<input name="city" required maxLength={80} defaultValue={user.city} autoComplete="address-level2"/></label>
    <label>{tr("State")}<input name="state" required maxLength={80} defaultValue={user.state} autoComplete="address-level1"/></label>
    <label>{tr("Postal PIN code")}<input name="pinCode" inputMode="numeric" required maxLength={6} pattern="[1-9][0-9]{5}" defaultValue={user.pinCode} autoComplete="postal-code"/></label>
    <small style={{gridColumn:"1/-1"}}>{tr("Reyalo Market collects payment and pays you the balance after the agreed commission on verified sales.")}</small>
  </>;
}
