import { useState } from 'react'
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Heart, LogOut, Mail, PackageCheck, ShoppingBag } from 'lucide-react'

function Field({ label, optional, children }) {
  return <label className="field"><span>{label}{optional && <em>OPTIONAL</em>}</span>{children}</label>
}

function PasswordField({ label = 'Password', value, onChange, autoComplete, placeholder }) {
  const [show, setShow] = useState(false)
  return (
    <Field label={label}>
      <span className="pw-wrap">
        <input type={show ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} autoComplete={autoComplete} placeholder={placeholder} minLength={8} required />
        <button type="button" className="pw-toggle" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </span>
    </Field>
  )
}

function Message({ text, tone }) {
  if (!text) return null
  const Icon = tone === 'error' ? AlertCircle : Check
  return <p className={`auth-message tone-${tone}`} role={tone === 'error' ? 'alert' : 'status'}><Icon size={16} /><span>{text}</span></p>
}

function Rules({ password }) {
  const rules = [['8+ characters', password.length >= 8], ['A letter and a number', /[A-Za-z]/.test(password) && /\d/.test(password)]]
  return <ul className="pw-rules" aria-label="Password requirements">{rules.map(([label, ok]) => <li key={label} className={ok ? 'ok' : ''}><Check size={12} />{label}</li>)}</ul>
}

const COPY = {
  'Sign in': ['Welcome back.', 'Sign in to check out faster and follow your orders.', 'SIGN IN'],
  'Create account': ['Create your account.', 'Save your details and keep track of every order.', 'CREATE ACCOUNT'],
  Forgot: ['Reset your password.', "Enter your email and we'll send you a reset link.", 'SEND RESET LINK'],
  NewPassword: ['Choose a new password.', 'Use at least 8 characters with a letter and a number.', 'UPDATE PASSWORD'],
}

export default function AccountPanel(p) {
  const { customer, customerProfile, profileError, mode, setMode, values, setField, busy, message, tone, onSubmit, pendingEmail, clearPending, onResend, onSignOut, onOpenOrders, ordersBusy, onOpenWishlist, onOpenCart, wishCount, cartCount, configured } = p

  if (!configured) return <div className="acct"><h3>Accounts are unavailable.</h3><p className="acct-sub">Customer accounts are not available right now. Please try again later.</p></div>

  if (customer && mode !== 'NewPassword') {
    if (!customerProfile) return (
      <div className="acct">
        <h3>We couldn't open your profile.</h3>
        <p className="acct-sub">This login isn't linked to a customer profile. Staff accounts can't use the storefront.</p>
        {profileError && <Message text={profileError} tone="error" />}
        <button className="button button-dark" onClick={onSignOut}>SIGN OUT <ArrowRight size={14} /></button>
      </div>
    )
    const name = customerProfile.full_name || ''
    const initials = name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'P'
    return (
      <div className="acct dash">
        <div className="dash-hero">
          <div className="avatar" aria-hidden="true">{initials}</div>
          <div><p className="eyebrow">MY ACCOUNT</p><h3>Hello, {name.split(' ')[0] || 'there'}.</h3><p className="account-email">{customer.email}</p></div>
        </div>
        <div className="dash-tiles">
          <button onClick={onOpenOrders} disabled={ordersBusy}><PackageCheck size={20} /><strong>{ordersBusy ? 'Loading…' : 'My orders'}</strong><span>Track your purchases</span></button>
          <button onClick={onOpenWishlist}><Heart size={20} /><strong>Saved items</strong><span>{wishCount} saved</span></button>
          <button onClick={onOpenCart}><ShoppingBag size={20} /><strong>My bag</strong><span>{cartCount} {cartCount === 1 ? 'item' : 'items'}</span></button>
        </div>
        <dl className="dash-details">
          <div><dt>Name</dt><dd>{name || '—'}</dd></div>
          <div><dt>Mobile</dt><dd>{customerProfile.phone || 'Not added'}</dd></div>
          <div><dt>Default address</dt><dd>{customerProfile.address || 'Not added'}</dd></div>
        </dl>
        <p className="dash-note">You can enter a different delivery address at checkout.</p>
        <button className="signout" onClick={onSignOut}><LogOut size={15} /> SIGN OUT</button>
      </div>
    )
  }

  if (pendingEmail) return (
    <div className="acct center">
      <div className="mail-mark"><Mail size={24} /></div>
      <h3>Check your inbox.</h3>
      <p className="acct-sub">We sent a confirmation link to <strong>{pendingEmail}</strong>. Open it, then come back and sign in.</p>
      <Message text={message} tone={tone} />
      <button className="button button-dark" disabled={busy} onClick={onResend}>{busy ? 'SENDING…' : 'RESEND EMAIL'}</button>
      <button className="continue-link" onClick={clearPending}>USE A DIFFERENT EMAIL</button>
    </div>
  )

  const [title, sub, cta] = COPY[mode] || COPY['Sign in']
  const creating = mode === 'Create account'
  const tabs = mode === 'Sign in' || creating
  return (
    <div className="acct">
      {tabs && <div className="auth-tabs" role="tablist">{['Sign in', 'Create account'].map(m => <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? 'auth-active' : ''} onClick={() => setMode(m)}>{m.toUpperCase()}</button>)}</div>}
      <h3>{title}</h3>
      <p className="acct-sub">{sub}</p>
      <form onSubmit={onSubmit} className="auth-form" noValidate={false}>
        {creating && <Field label="Full name"><input value={values.name} onChange={e => setField('name', e.target.value)} autoComplete="name" placeholder="Your full name" required /></Field>}
        {mode !== 'NewPassword' && <Field label="Email address"><input type="email" value={values.email} onChange={e => setField('email', e.target.value)} autoComplete="email" inputMode="email" placeholder="you@example.com" required /></Field>}
        {(mode === 'Sign in' || creating || mode === 'NewPassword') && <PasswordField label={mode === 'NewPassword' ? 'New password' : 'Password'} value={values.password} onChange={v => setField('password', v)} autoComplete={mode === 'Sign in' ? 'current-password' : 'new-password'} placeholder={mode === 'Sign in' ? 'Your password' : 'Create a password'} />}
        {(creating || mode === 'NewPassword') && <Rules password={values.password} />}
        {mode === 'Sign in' && <button type="button" className="forgot" onClick={() => setMode('Forgot')}>Forgot your password?</button>}
        {creating && <>
          <Field label="Mobile number" optional><input type="tel" value={values.phone} onChange={e => setField('phone', e.target.value)} autoComplete="tel" inputMode="tel" placeholder="09XX XXX XXXX" /></Field>
          <Field label="Default address" optional><input value={values.address} onChange={e => setField('address', e.target.value)} autoComplete="street-address" placeholder="House / unit, street, barangay, city" /></Field>
        </>}
        <Message text={message} tone={tone} />
        <button className="button button-dark" type="submit" disabled={busy}>{busy ? 'PLEASE WAIT…' : cta} <ArrowRight size={15} /></button>
        {mode === 'Forgot' && <button type="button" className="continue-link" onClick={() => setMode('Sign in')}>BACK TO SIGN IN</button>}
      </form>
      {creating && <p className="acct-fine">Staff accounts can't be used for the storefront. Use a customer email.</p>}
    </div>
  )
}
