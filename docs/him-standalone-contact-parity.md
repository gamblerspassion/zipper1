# Standalone Home Internet Match receiver: contact parity

The Internet-4-All contact form collects name, email, subject and message, not a service address. Home Internet Match retains that exact form contract. The separately deployed FIN-derived Apps Script must validate address and ZIP for signup only. In its validLead function replace the common name/address/ZIP check with:

```javascript
  if (!str(d.first_name, 60)) return false;
  if (d.form_type === 'signup' && (
    !str(d.address, 250) ||
    !/^\d{5}$/.test(str(d.zip, 5))
  )) return false;
```

No other Apps Script changes required for contact acceptance. The backend retains the original contact reference mapping and acknowledges only matching saved rows. Update the existing Apps Script deployment; repository changes alone cannot change deployed Google code. Do not enter placeholder customer addresses or ZIP codes. No changes to FIN or Internet-4-All.
