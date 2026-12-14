export const vendorFields = {
  storeName: String, phone: String, address: String, city: String, state: String,
  pinCode: String, upiId: String
};

export function parseVendor(data) {
  const fields = Object.fromEntries(Object.keys(vendorFields).map(key =>
    [key, typeof data?.[key] === 'string' ? data[key].trim() : '']));
  const {storeName,phone,address,city,state,pinCode,upiId} = fields;
  if (!storeName || storeName.length>80) return {error:'Enter a store name (up to 80 characters).'};
  if (!/^(?:\+91[ -]?)?\d{10}$/.test(phone)) return {error:'Enter a 10-digit mobile number.'};
  if (!address || address.length>400 || !city || !state || city.length>80 || state.length>80)
    return {error:'Enter the business address, city and state.'};
  if (!/^[1-9]\d{5}$/.test(pinCode)) return {error:'Enter a six-digit postal PIN code.'};
  if (upiId.length>100 || !/^[a-z0-9][a-z0-9._-]*@[a-z0-9][a-z0-9.-]*$/i.test(upiId))
    return {error:'Enter a UPI ID in the format store@bank.'};
  return {fields};
}
