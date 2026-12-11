import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, supabaseConfigured, catalogIntegrationEnabled } from './supabase'
import { loadStorefrontCatalog } from './catalog'
import ProductCard, { ProductSkeletons, SafeImage } from './components/ProductCard'
import { trustItems } from './storeConfig'
import useReveal from './hooks/useReveal'
import AccountPanel from './components/AccountPanel'
import { friendlyAuthError } from './lib/authErrors'
import { Search, ShoppingBag, UserRound, Heart, Menu, X, ArrowRight, ArrowUpRight, ChevronDown, Plus, Minus, SlidersHorizontal, Check, Trash2, Truck, ShieldCheck, CreditCard, Package, PackageCheck } from 'lucide-react'

const demoProducts = [
  { id: 1, name: 'The Everyday Shirt', category: 'Tops', price: 899, oldPrice: null, color: 'Ivory', sizes: ['XS','S','M','L','XL'], tag: 'BESTSELLER', image: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=85', description: 'A relaxed everyday essential, cut with a clean silhouette and a soft, breathable hand feel.' },
  { id: 2, name: 'Soft Structure Blazer', category: 'Outerwear', price: 1899, oldPrice: null, color: 'Sand', sizes: ['S','M','L','XL'], tag: 'NEW', image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1000&q=85', description: 'An easy layer with a refined shape. Made to move effortlessly from workdays to weekends.' },
  { id: 3, name: 'Relaxed Straight Denim', category: 'Bottoms', price: 1499, oldPrice: 1699, color: 'Washed blue', sizes: ['26','28','30','32','34'], tag: 'SALE', image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=1000&q=85', description: 'A timeless straight-leg profile with a comfortable rise and an easy, lived-in wash.' },
  { id: 4, name: 'Weekend Knit Polo', category: 'Tops', price: 1099, oldPrice: null, color: 'Espresso', sizes: ['S','M','L','XL'], tag: '', image: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1000&q=85', description: 'A textured knit polo that brings a considered finish to your off-duty uniform.' },
  { id: 5, name: 'Essential Wide Trousers', category: 'Bottoms', price: 1399, oldPrice: null, color: 'Charcoal', sizes: ['XS','S','M','L'], tag: 'NEW', image: 'https://images.unsplash.com/photo-1506629905607-d9d8d7f3b7d8?auto=format&fit=crop&w=1000&q=85', description: 'Fluid wide-leg trousers designed for all-day comfort and understated polish.' },
  { id: 6, name: 'Daily Carry Tote', category: 'Accessories', price: 699, oldPrice: null, color: 'Natural', sizes: ['One size'], tag: '', image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1000&q=85', description: 'A simple, versatile carryall with room for everything you need throughout the day.' },
  { id: 7, name: 'Classic Cotton Tee', category: 'Tops', price: 599, oldPrice: null, color: 'White', sizes: ['XS','S','M','L','XL'], tag: '', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1000&q=85', description: 'A reliable wardrobe foundation in soft cotton with a balanced, everyday fit.' },
  { id: 8, name: 'Modern City Jacket', category: 'Outerwear', price: 2199, oldPrice: null, color: 'Olive', sizes: ['S','M','L','XL'], tag: 'LIMITED', image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=85', description: 'A light outer layer with functional details and a quietly confident shape.' },
]
const money = n => `₱${Number(n).toLocaleString('en-PH')}`

// Customer-facing collections intentionally group the smaller inventory categories.
// These labels match the live category names used by the P Retail Clothing catalog.
const categoryGroups = {
  Tops: ['t-shirts', 'polo shirts', 'tops', 'shirts'],
  Bottoms: ['jeans', 'shorts', 'trousers', 'pants', 'bottoms'],
  Outerwear: ['hoodies', 'jackets', 'coats', 'sweatshirts', 'outerwear'],
}
const normalizeCategory = value => String(value ?? '').trim().toLocaleLowerCase()
const matchesCategory = (productCategory, selectedCategory) => {
  if (selectedCategory === 'All') return true
  const actual = normalizeCategory(productCategory)
  const groupedValues = categoryGroups[selectedCategory]
  return groupedValues
    ? groupedValues.includes(actual)
    : actual === normalizeCategory(selectedCategory)
}

function App() {
  useReveal()
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => { const on = () => setScrolled(window.scrollY > 40); on(); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on) }, [])
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('pr_cart') || '[]')
      return Array.isArray(saved) ? saved.filter(item => item && item.id && Number(item.qty) > 0).map(item => ({ ...item, qty: Number(item.qty), price: Number(item.price || 0) })) : []
    } catch {
      return []
    }
  })
  const [wishlist, setWishlist] = useState(() => { try { return JSON.parse(localStorage.getItem('pr_wishlist') || '[]') } catch { return [] } })
  const [selected, setSelected] = useState(null)
  const [selectedSize, setSelectedSize] = useState('')
  const [drawer, setDrawer] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [sort, setSort] = useState('featured')
  const [notice, setNotice] = useState('')
  const [authMode, setAuthMode] = useState('Sign in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [customer, setCustomer] = useState(null)
  const [customerProfile, setCustomerProfile] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [registrationName, setRegistrationName] = useState('')
  const [registrationPhone, setRegistrationPhone] = useState('')
  const [registrationAddress, setRegistrationAddress] = useState('')
  const [checkoutStep, setCheckoutStep] = useState(1)
  const [checkoutForm, setCheckoutForm] = useState({ fullName: '', phone: '', address: '', barangay: '', city: '', postalCode: '', notes: '' })
  const [placeOrderBusy, setPlaceOrderBusy] = useState(false)
  const checkoutAttemptRef = useRef({ signature: '', key: '' })
  const modalRef = useRef(null)
  const drawerRef = useRef(null)
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [placedOrder, setPlacedOrder] = useState(null)
  const [orders, setOrders] = useState([])
  const [ordersBusy, setOrdersBusy] = useState(false)
  const [ordersError, setOrdersError] = useState('')
  const [catalogProducts, setCatalogProducts] = useState(() => catalogIntegrationEnabled ? [] : null)
  const [catalogState, setCatalogState] = useState(() => catalogIntegrationEnabled ? 'loading' : 'demo')
  const [catalogError, setCatalogError] = useState('')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [authTone, setAuthTone] = useState('error')
  const [pendingEmail, setPendingEmail] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)
  const [authMessage, setAuthMessage] = useState('')

  const products = catalogProducts ?? demoProducts
  const visibleProducts = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase()
    let list = products.filter(p => {
      const searchable = [p.name, p.category, p.color, p.description, ...(p.sizes || [])]
        .filter(Boolean).join(' ').toLocaleLowerCase()
      return matchesCategory(p.category, category)
        && (!inStockOnly || p.inStock !== false)
        && (!searchTerm || searchable.includes(searchTerm))
    })
    if (sort === 'low') list = [...list].sort((a,b) => a.price-b.price)
    if (sort === 'high') list = [...list].sort((a,b) => b.price-a.price)
    return list
  }, [products, category, query, sort, inStockOnly])
  useEffect(() => { try { localStorage.setItem('pr_wishlist', JSON.stringify(wishlist)) } catch { /* storage unavailable */ } }, [wishlist])
  useEffect(() => { try { localStorage.setItem('pr_cart', JSON.stringify(cart)) } catch { /* storage unavailable */ } }, [cart])
  const filterCategories = useMemo(() => {
    const actualCategories = [...new Set(products.map(p => p.category).filter(Boolean))]
    const normalizedActual = new Set(actualCategories.map(normalizeCategory))
    const groupedActual = new Set(Object.values(categoryGroups).flat())
    const collectionLabels = ['Tops', 'Bottoms', 'Outerwear']
      .filter(label => categoryGroups[label].some(name => normalizedActual.has(name)))
    const standaloneCategories = actualCategories.filter(name => !groupedActual.has(normalizeCategory(name)))
    return ['All', ...collectionLabels, ...standaloneCategories]
  }, [products])
  const cartCount = cart.reduce((n, item) => n + item.qty, 0)
  const wishedProducts = useMemo(() => products.filter(p => wishlist.includes(p.id)), [products, wishlist])
  const subtotal = cart.reduce((n, item) => n + item.price * item.qty, 0)
  const flash = (message, ms = 2600) => { setNotice(message); window.clearTimeout(flash.timer); flash.timer = window.setTimeout(() => setNotice(''), ms) }
  const showAuth = (text, tone = 'error') => { setAuthMessage(text); setAuthTone(tone) }
  const changeAuthMode = m => { setAuthMode(m); showAuth('') }
  const goShop = () => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const browseCollection = collection => {
    setCategory(collection)
    setQuery('')
    setInStockOnly(false)
    setSort('featured')
    setMobileNav(false)
    goShop()
  }
  const hasActiveFilters = category !== 'All' || Boolean(query.trim()) || inStockOnly || sort !== 'featured'
  const clearFilters = () => { setCategory('All'); setQuery(''); setInStockOnly(false); setSort('featured') }

  const resolveCustomerProfile = async user => {
    if (!supabase || !user?.id) return null

    const { data: existingProfile, error: profileLookupError } = await supabase.rpc('storefront_get_my_profile')
    if (profileLookupError) throw profileLookupError
    if (existingProfile) return existingProfile

    // New accounts keep the registration fields in Auth user metadata until
    // email confirmation is complete. The RPC verifies the email and refuses
    // to link any account that already belongs to user_staff.
    const metadata = user.user_metadata || {}
    if (metadata.full_name) {
      const { data: linkedProfile, error: linkError } = await supabase.rpc('storefront_register_customer', {
        p_full_name: metadata.full_name,
        p_phone: metadata.phone || null,
        p_address: metadata.address || null,
      })
      if (linkError) throw linkError
      return linkedProfile
    }
    return null
  }

  useEffect(() => {
    let alive = true
    if (!supabase || !supabaseConfigured) return () => { alive = false }
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive || error) return
      setCustomer(data.session?.user || null)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return
      if (event === 'PASSWORD_RECOVERY') { setAuthMode('NewPassword'); setDrawer('account') }
      setCustomer(session?.user || null)
      if (!session?.user) {
        setCustomerProfile(null)
        setOrders([])
      }
    })
    return () => { alive = false; listener.subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    let alive = true
    if (!customer?.id || !supabase) {
      setCustomerProfile(null)
      setProfileError('')
      return () => { alive = false }
    }
    setCustomerProfile(null)
    setProfileError('')
    resolveCustomerProfile(customer).then(profile => {
      if (!alive) return
      setCustomerProfile(profile)
      if (profile) {
        setRegistrationName(profile.full_name || '')
        setRegistrationPhone(profile.phone || '')
        setRegistrationAddress(profile.address || '')
        setCheckoutForm(current => ({ ...current, fullName: profile.full_name || '', phone: profile.phone || '' }))
      }
    }).catch(error => {
      if (!alive) return
      setProfileError(error.message || 'Could not load your customer profile.')
    })
    return () => { alive = false }
  }, [customer?.id])

  const loadCatalog = useCallback(() => {
    setCatalogState('loading')
    setCatalogError('')
    return loadStorefrontCatalog().then(rows => {
      setCatalogProducts(rows)
      setCatalogState('live')
    }).catch(error => {
      console.error(error)
      setCatalogProducts([])
      setCatalogError(error.message)
      setCatalogState('error')
    })
  }, [])
  useEffect(() => { if (catalogIntegrationEnabled) loadCatalog() }, [loadCatalog])

  // Treat the product detail and side panel as real dialogs for keyboard and screen-reader users.
  useEffect(() => {
    const layer = selected ? modalRef.current : drawer ? drawerRef.current : null
    if (!layer) return undefined

    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const getFocusable = () => [...layer.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )].filter(element => element.offsetParent !== null && element.getAttribute('aria-hidden') !== 'true')

    const initialFocus = layer.querySelector('.close-button') || layer.querySelector('.drawer-head button') || getFocusable()[0]
    initialFocus?.focus()

    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (selected) setSelected(null)
        else setDrawer('')
        return
      }
      if (event.key !== 'Tab') return
      const focusable = getFocusable()
      if (!focusable.length) {
        event.preventDefault()
        layer.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus()
    }
  }, [drawer, selected])

  const addToCart = (product, size) => {
    if (!size) { flash('Please select a size first.'); return }
    const variant = product.variants?.find(v => String(v.size) === String(size)) || null
    const variantId = variant?.id || product.id
    const variantInStock = variant ? variant.inStock : product.inStock
    if (!variantId) { flash('This product option is unavailable.'); return }
    if (variantInStock === false) { flash('This size is currently out of stock.'); return }

    const unitPrice = Number(variant?.price ?? product.price)
    setCart(prev => {
      const found = prev.find(x => x.id === product.id && x.size === size)
      return found
        ? prev.map(x => x.id === product.id && x.size === size ? { ...x, qty: x.qty + 1 } : x)
        : [...prev, { ...product, variantId, price: unitPrice, size, qty: 1 }]
    })
    setSelected(null)
    setDrawer('cart')
    flash('Added to your bag')
  }
  const updateQty = (id, size, delta) => setCart(prev => {
    const item = prev.find(x => x.id === id && x.size === size)
    if (!item) return prev
    const nextQty = item.qty + delta
    return prev.map(x => x.id === id && x.size === size ? {...x, qty:nextQty} : x).filter(x => x.qty > 0)
  })
  const toggleWish = useCallback(id => setWishlist(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev,id]), [])
  const openProduct = useCallback(p => {
    const variants = Array.isArray(p.variants) ? p.variants : []
    const preferred = variants.find(v => v.inStock && String(v.size).toUpperCase() === 'M')
      || variants.find(v => v.inStock)
      || variants[0]
    setSelected(p)
    setSelectedSize(preferred?.size || p.sizes?.[0] || 'One size')
  }, [])
  const submitAuth = async e => {
    e.preventDefault()
    if (!supabase) { showAuth('Customer accounts are not available right now.'); return }
    const cleanEmail = email.trim()
    if (authMode === 'Create account') {
      if (!registrationName.trim()) { showAuth('Please enter your full name.'); return }
    }
    if ((authMode === 'Create account' || authMode === 'NewPassword') && (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))) {
      showAuth('Use at least 8 characters with a letter and a number.')
      return
    }
    setAuthBusy(true)
    showAuth('')
    try {
      if (authMode === 'Forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo: window.location.origin })
        if (error) throw error
        showAuth('If an account exists for that email, a reset link is on its way.', 'success')
      } else if (authMode === 'NewPassword') {
        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error
        setPassword('')
        setAuthMode('Sign in')
        flash('Your password has been updated.')
      } else if (authMode === 'Create account') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { full_name: registrationName.trim(), phone: registrationPhone.trim(), address: registrationAddress.trim() } },
        })
        if (error) throw error
        if (data.session?.user) {
          const profile = await resolveCustomerProfile(data.session.user)
          if (!profile) throw new Error('Your account was created, but its customer profile could not be linked. Please contact the store.')
          setCustomer(data.session.user)
          setCustomerProfile(profile)
          flash('Your customer account is ready.')
        } else {
          setPendingEmail(cleanEmail)
        }
        setPassword('')
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
        if (error) throw error
        const profile = await resolveCustomerProfile(data.user)
        if (!profile) throw new Error('This login is not linked to a P Retail customer profile. Please create a customer account. Staff accounts cannot use the customer storefront.')
        setCustomer(data.user)
        setCustomerProfile(profile)
        setPassword('')
        flash('Signed in successfully.')
      }
    } catch (error) {
      console.error(error)
      showAuth(friendlyAuthError(error))
    } finally {
      setAuthBusy(false)
    }
  }

  const resendConfirmation = async () => {
    if (!supabase || !pendingEmail) return
    setAuthBusy(true)
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email: pendingEmail })
      if (error) throw error
      showAuth('Confirmation email sent again.', 'success')
    } catch (error) {
      showAuth(friendlyAuthError(error))
    } finally {
      setAuthBusy(false)
    }
  }

  const signOutCustomer = async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut()
      if (error) { flash(error.message); return }
    }
    setCustomer(null)
    setCustomerProfile(null)
    setOrders([])
    flash('Signed out.')
  }

  const loadMyOrders = async () => {
    if (!supabase || !customerProfile) return
    setOrdersBusy(true)
    setOrdersError('')
    try {
      const { data, error } = await supabase.rpc('storefront_get_my_orders')
      if (error) throw error
      setOrders(Array.isArray(data) ? data : [])
      setDrawer('orders')
    } catch (error) {
      setOrdersError(error.message || 'Could not load your orders.')
      setDrawer('orders')
    } finally {
      setOrdersBusy(false)
    }
  }

  const placeCustomerOrder = async () => {
    if (!supabase || !customerProfile || catalogState !== 'live') {
      flash('Customer account and live product catalog are required to place an order.')
      return
    }
    if (!cart.length) return
    const shippingAddress = [checkoutForm.address, checkoutForm.barangay, checkoutForm.city, checkoutForm.postalCode]
      .map(value => value.trim())
      .filter(Boolean)
      .join(', ')
    setPlaceOrderBusy(true)
    try {
      // Each cart line stores the real product UUID for its selected size variant.
      const orderItems = cart.map(item => ({
        product_id: item.variantId || item.id,
        quantity: item.qty,
      }))
      const orderSignature = JSON.stringify({
        items: orderItems,
        recipient: checkoutForm.fullName.trim(),
        phone: checkoutForm.phone.trim(),
        address: shippingAddress,
        notes: checkoutForm.notes || null,
        paymentMethod: 'To be confirmed',
      })
      if (!checkoutAttemptRef.current.key || checkoutAttemptRef.current.signature !== orderSignature) {
        checkoutAttemptRef.current = { signature: orderSignature, key: crypto.randomUUID() }
      }

      const { data, error } = await supabase.rpc('storefront_create_order', {
        p_items: orderItems,
        p_idempotency_key: checkoutAttemptRef.current.key,
        p_recipient_name: checkoutForm.fullName.trim(),
        p_recipient_phone: checkoutForm.phone.trim(),
        p_shipping_address: shippingAddress,
        p_delivery_notes: checkoutForm.notes || null,
        p_payment_method: 'To be confirmed',
      })
      if (error) throw error
      checkoutAttemptRef.current = { signature: '', key: '' }
      setPlacedOrder(data)
      setOrderPlaced(true)
      setCart([])
      // Refresh the catalog so the product availability indicators reflect stock reservations.
      try {
        const rows = await loadStorefrontCatalog()
        setCatalogProducts(rows)
      } catch {
        // The order is already confirmed by the database; catalog refresh can be retried later.
      }
    } catch (error) {
      console.error(error)
      flash(error.message || 'We could not place your order. Please review your cart and try again.', 7000)
    } finally {
      setPlaceOrderBusy(false)
    }
  }
  const startCheckout = () => {
    if (!customer || !customerProfile) {
      setAuthMode('Sign in')
      setDrawer('account')
      setAuthMessage('Please sign in with a registered P Retail customer account before checkout.')
      return
    }
    if (catalogState !== 'live') {
      flash('Live product connection is required before checkout can be enabled.')
      return
    }
    setCheckoutForm(current => ({
      ...current,
      fullName: customerProfile.full_name || current.fullName,
      phone: customerProfile.phone || current.phone,
      address: customerProfile.address || current.address,
    }))
    setCheckoutStep(1)
    setOrderPlaced(false)
    setPlacedOrder(null)
    setDrawer('checkout')
  }

  return <div className={`site-shell editorial-store ${scrolled ? 'is-scrolled' : ''}`}>
    <a className="skip-link" href="#shop">Skip to products</a>
    <div className="announcement"><span>THE EVERYDAY UNIFORM, REWORKED</span><b aria-hidden="true">✳</b><span>NEW SEASON / NEW PERSPECTIVES</span><ArrowUpRight size={12}/></div>
    <header className="header">
      <button className="icon-button mobile-menu" onClick={() => setMobileNav(!mobileNav)} aria-label={mobileNav ? "Close menu" : "Open menu"} aria-controls="primary-navigation" aria-expanded={mobileNav}>{mobileNav ? <X size={21}/> : <Menu size={21}/>}</button>
      <a className="wordmark" href="#top" aria-label="P Retail home" onClick={() => {setCategory('All');setQuery('')}}><b className="wm-p">P/</b><span>RETAIL</span></a>
      <nav id="primary-navigation" className={`main-nav ${mobileNav ? 'nav-open' : ''}`} aria-label="Shopping categories">
        {filterCategories.map(n=><button key={n} className={n===category?'nav-active':''} onClick={()=>browseCollection(n)}>{n==='All'?'Shop all':n}</button>)}
      </nav>
      <div className="header-actions">
        <label className="search-box"><Search size={17}/><input aria-label="Search products" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')goShop()}} placeholder="Search pieces" /></label>
        <button className="icon-button search-toggle" aria-label="Search" aria-controls="mobile-search-panel" aria-expanded={searchOpen} onClick={()=>setSearchOpen(o=>!o)}><Search size={19}/></button>
        <button className="icon-button wish-trigger" aria-label={`Saved items (${wishlist.length})`} onClick={()=>setDrawer('wishlist')}><Heart size={19}/>{wishlist.length>0 && <span className="bag-count">{wishlist.length}</span>}</button>
        <button className="icon-button account-trigger" aria-label="Account" onClick={()=>setDrawer('account')}><UserRound size={19}/></button>
        <button className="icon-button bag-trigger" aria-label={`Shopping bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`} onClick={()=>setDrawer('cart')}><ShoppingBag size={19}/><span key={cartCount} className="bag-count pop">{cartCount}</span></button>
      </div>
    </header>
    {searchOpen && <div id="mobile-search-panel" className="mobile-search" role="search"><Search size={17}/><input autoFocus value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){goShop();setSearchOpen(false)}}} placeholder="Search pieces" aria-label="Search pieces"/><button className="icon-button" aria-label="Close search" onClick={()=>setSearchOpen(false)}><X size={18}/></button></div>}

    <main id="top" tabIndex={-1}>
      <section className="editorial-hero" aria-labelledby="hero-title">
        <div className="editorial-kicker"><span>INDEPENDENT STYLE / P RETAIL CLOTHING</span><span>COLLECTION 001&nbsp; — &nbsp;EVERYDAY FORM</span></div>
        <div className="editorial-hero-grid">
          <div className="editorial-hero-copy">
            <p className="eyebrow">THE NEW EVERYDAY / 2026</p>
            <h1 id="hero-title">MAKE<br/><span>ROOM</span><br/>FOR <em>YOU.</em></h1>
            <p className="editorial-hero-description">Everyday staples. Considered details.<br/>Made for the way you move.</p>
            <button className="button button-dark" onClick={goShop}>EXPLORE THE COLLECTION <ArrowRight size={15}/></button>
            <div className="editorial-hero-meta"><span>01 / FIND YOUR FORM</span><span>DESIGNED FOR EVERY DAY</span></div>
          </div>
          <div className="editorial-collage" aria-label="P Retail fashion editorial">
            <div className="collage-photo collage-main">
              <img src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=88" alt="Friends wearing contemporary everyday fashion" fetchPriority="high" decoding="async" />
              <span className="collage-caption">01 / THE EVERYDAY EDIT</span>
            </div>
            <div className="collage-side">
              <div className="collage-photo collage-secondary"><img src="https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=760&q=85" alt="Relaxed contemporary outfit" decoding="async"/><span className="collage-caption">02 / EASY LAYERS</span></div>
              <div className="collage-poster"><span>ISSUE NO. 01</span><strong>P<span>/</span>R</strong><p>THE PIECES<br/>YOU LIVE IN.</p><i>EST. FOR EVERYDAY ↗</i></div>
            </div>
            <div className="collage-index">P/001</div>
          </div>
        </div>
        <div className="editorial-hero-footer"><span>GOOD FIT. GOOD FEEL. NO FUSS.</span><span>SCROLL TO EXPLORE ↓</span></div>
      </section>

      <div className="editorial-marquee" aria-label="P Retail Clothing, everyday style"><div className="marquee-track"><span>P/RETAIL</span><b>✳</b><span>EVERYDAY, REWORKED</span><b>✳</b><span>WEAR IT YOUR WAY</span><b>✳</b><span>P/RETAIL</span><b>✳</b><span>EVERYDAY, REWORKED</span><b>✳</b><span>WEAR IT YOUR WAY</span><b>✳</b></div></div>

      <div className="trust-strip">{trustItems.map(t=>{const Icon={truck:Truck,shield:ShieldCheck,card:CreditCard,box:Package}[t.icon];return <div className="trust-item" key={t.title}><Icon size={20}/><span>{t.title}<small>{t.text}</small></span></div>})}</div>

      <section className="shop-section section-wrap" id="shop">
        <div className="section-heading shop-heading reveal"><div><p className="eyebrow">NEW SEASON</p><h2>The <em>collection.</em></h2></div><p className="section-note">{catalogState==='live'||catalogState==='demo'?`${products.length} PIECES`:''}</p></div>
        <div className="shop-toolbar sticky-toolbar">
          <div className="filter-tabs">{filterCategories.map(c=><button key={c} onClick={()=>setCategory(c)} className={category===c?'filter-active':''}>{c}</button>)}</div>
          <div className="toolbar-right">
            <label className="stock-toggle"><input type="checkbox" checked={inStockOnly} onChange={e=>setInStockOnly(e.target.checked)}/> In stock only</label>
            <label className="sort-select"><SlidersHorizontal size={14}/><select value={sort} onChange={e=>setSort(e.target.value)} aria-label="Sort products"><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select><ChevronDown size={13}/></label>
          </div>
        </div>
        {catalogState==='loading' && <ProductSkeletons/>}
        {catalogState==='error' && <div className="empty-state"><Package size={24}/><h3>We couldn't load the collection</h3><p>Please check your connection and try again.</p><button className="text-link" onClick={loadCatalog}>TRY AGAIN <ArrowRight size={14}/></button></div>}
        {(catalogState==='live'||catalogState==='demo') && <>
          <div className="results-meta">
            <p className="result-count" aria-live="polite">SHOWING {visibleProducts.length} OF {products.length} PIECES</p>
            {hasActiveFilters && <button className="clear-filters" type="button" onClick={clearFilters}>CLEAR FILTERS <X size={13}/></button>}
          </div>
          {visibleProducts.length>0 ? <div className="product-grid">{visibleProducts.map((p,i)=><ProductCard key={p.id} index={i} product={p} wished={wishlist.includes(p.id)} onOpen={openProduct} onToggleWish={toggleWish}/>)}</div>
          : <div className="empty-state"><Search size={24}/><h3>No pieces found</h3><p>Try another search or browse all items.</p><button className="text-link" onClick={()=>{setQuery('');setCategory('All');setInStockOnly(false)}}>CLEAR FILTERS <ArrowRight size={14}/></button></div>}
        </>}
      </section>

      <section className="intro section-wrap brand-interlude reveal">
        <div className="interlude-index">P/02 <span>—</span> OUR POINT OF VIEW</div>
        <div className="interlude-main"><p className="eyebrow">A MORE CONSIDERED WARDROBE</p><h2>GOOD CLOTHES.<br/><em>GOOD DAYS.</em></h2></div>
        <div className="interlude-side"><p className="intro-text">The pieces you reach for, again and again. P Retail brings together everyday essentials and modern favorites for wherever the day takes you.</p><button className="text-link" onClick={goShop}>FIND YOUR NEXT FAVORITE <ArrowRight size={15}/></button></div>
      </section>

      <section className="category-editorial section-wrap">
        <div className="section-heading reveal"><div><p className="eyebrow">02 / FIND YOUR FORM</p><h2>SHOP BY <em>MOOD.</em></h2></div><span className="section-note">A FEW GOOD PLACES TO START</span></div>
        <div className="category-grid reveal">
          <button className="category-tile tile-large" onClick={()=>browseCollection('Tops')}><img src="https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=1100&q=85" alt="Tops collection"/><span className="tile-label"><small>01 / THE FOUNDATION</small><strong>Easy <em>layers</em></strong><i>SHOP TOPS <ArrowUpRight size={14}/></i></span></button>
          <button className="category-tile" onClick={()=>browseCollection('Bottoms')}><img src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85" alt="Bottoms collection"/><span className="tile-label"><small>02 / THE EVERYDAY</small><strong>Off-duty <em>ease</em></strong><i>SHOP BOTTOMS <ArrowUpRight size={14}/></i></span></button>
          <button className="category-tile" onClick={()=>browseCollection('Outerwear')}><img src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=85" alt="Outerwear collection"/><span className="tile-label"><small>03 / THE FINISHING TOUCH</small><strong>One more <em>layer</em></strong><i>SHOP OUTERWEAR <ArrowUpRight size={14}/></i></span></button>
        </div>
      </section>

      <section className="campaign section-wrap reveal"><div className="campaign-image"><img src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1300&q=90" alt="P Retail contemporary fashion editorial" loading="lazy"/></div><div className="campaign-copy"><p className="eyebrow">03 / THE P RETAIL POINT OF VIEW</p><h2>LESS NOISE.<br/><em>MORE YOU.</em></h2><p>We believe getting dressed should feel simple. Start with pieces that work hard, feel good, and make getting out the door a little easier.</p><button className="text-link" onClick={goShop}>EXPLORE THE COLLECTION <ArrowRight size={15}/></button><span className="campaign-index">P/RETAIL — EVERYDAY, REWORKED</span></div></section>


    </main>

    <footer className="footer"><div className="footer-top"><div className="footer-brand"><a className="wordmark" href="#top" aria-label="P Retail home"><b className="wm-p">P/</b><span>RETAIL</span></a><p>Everyday pieces.<br/>Made for your moments.</p></div><div className="footer-col"><strong>EXPLORE</strong><a href="#shop" onClick={()=>setCategory('All')}>Shop all</a><a href="#shop" onClick={()=>setCategory('Tops')}>Tops</a><a href="#shop" onClick={()=>setCategory('Bottoms')}>Bottoms</a><a href="#shop" onClick={()=>setCategory('Accessories')}>Accessories</a></div><div className="footer-col"><strong>YOUR ACCOUNT</strong><button onClick={()=>setDrawer('account')}>Sign in / Register</button><button onClick={()=>setDrawer('cart')}>Shopping bag ({cartCount})</button><button onClick={()=>setDrawer('wishlist')}>Saved items ({wishlist.length})</button></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} P RETAIL CLOTHING. ALL RIGHTS RESERVED.</span></div></footer>

    {notice && <div className="toast" role="status" aria-live="polite"><Check size={15}/>{notice}</div>}

    {selected && <div className="modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null)}}><div className="product-modal" ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="product-dialog-title" tabIndex={-1}><button className="close-button" aria-label="Close product details" onClick={()=>setSelected(null)}><X size={20}/></button><div className="modal-product-image"><SafeImage src={selected.image} alt={selected.name} eager/></div><div className="modal-product-copy"><p className="eyebrow">{selected.category}</p><h2 id="product-dialog-title">{selected.name}</h2><strong className="modal-price">{money(selected.price)}</strong><p>{selected.description}</p><div className="choice-label">COLOR <span>{selected.color}</span></div><div className="choice-label size-label">SELECT SIZE</div><div className="size-options">{selected.sizes.map(s=>{const variant=selected.variants?.find(v=>String(v.size)===String(s));const soldOut=variant?variant.inStock===false:selected.inStock===false;return <button type="button" key={s} disabled={soldOut} onClick={()=>setSelectedSize(s)} className={selectedSize===s?'size-selected':''}>{s}</button>})}</div>{(() => {const variant=selected.variants?.find(v=>String(v.size)===String(selectedSize));const selectedOut=variant?variant.inStock===false:selected.inStock===false;return <>{selectedOut && <p className="stock-note">THIS SIZE IS CURRENTLY OUT OF STOCK</p>}<button className="button button-dark add-button" disabled={selectedOut} onClick={()=>addToCart(selected,selectedSize)}>ADD TO BAG — {money(variant?.price ?? selected.price)} <ArrowRight size={15}/></button></>})()}</div></div></div>}

    {drawer && <div className="drawer-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setDrawer('')}}><aside className="drawer" ref={drawerRef} role="dialog" aria-modal="true" aria-labelledby="drawer-title" tabIndex={-1}><div className="drawer-head"><div><p className="eyebrow">P RETAIL CLOTHING</p><h2 id="drawer-title">{drawer==='cart'?'Your bag':drawer==='account'?'Your account':drawer==='orders'?'Your orders':drawer==='wishlist'?'Saved items':'Checkout'}</h2></div><button className="icon-button" aria-label="Close" onClick={()=>setDrawer('')}><X size={21}/></button></div>
      {drawer==='wishlist' && (wishedProducts.length===0
        ? <div className="drawer-empty"><Heart size={34}/><h3>Nothing saved yet.</h3><p>Tap the heart on any piece to keep it here.</p><button className="button button-dark" onClick={()=>{setDrawer('');goShop()}}>BROWSE THE COLLECTION <ArrowRight size={14}/></button></div>
        : <div className="cart-lines">{wishedProducts.map(p=><div className="cart-line" key={p.id}><SafeImage src={p.image} alt={p.name}/><div className="cart-line-info"><h3>{p.name}</h3><p>{p.color} · {p.category}</p><strong>{money(p.price)}</strong><div className="qty-control"><button className="text-link" onClick={()=>{setDrawer('');openProduct(p)}}>VIEW PIECE</button><button className="remove-item" onClick={()=>toggleWish(p.id)} aria-label={`Remove ${p.name} from saved items`}><Trash2 size={13}/></button></div></div></div>)}</div>)}
      {drawer==='cart' && <>{cart.length===0?<div className="drawer-empty"><ShoppingBag size={34}/><h3>Your bag is taking a break.</h3><p>Find something you love and it will show up here.</p><button className="button button-dark" onClick={()=>{setDrawer('');document.getElementById('shop').scrollIntoView({behavior:'smooth'})}}>CONTINUE SHOPPING <ArrowRight size={14}/></button></div>:<><div className="cart-lines">{cart.map(item=><div className="cart-line" key={`${item.id}-${item.size}`}><SafeImage src={item.image} alt={item.name}/><div className="cart-line-info"><h3>{item.name}</h3><p>{item.color} · Size {item.size}</p><strong>{money(item.price)}</strong><div className="qty-control"><button onClick={()=>updateQty(item.id,item.size,-1)}><Minus size={12}/></button><span>{item.qty}</span><button onClick={()=>updateQty(item.id,item.size,1)}><Plus size={12}/></button><button className="remove-item" onClick={()=>updateQty(item.id,item.size,-item.qty)}><Trash2 size={13}/></button></div></div></div>)}</div><div className="cart-summary"><div><span>Subtotal</span><strong>{money(subtotal)}</strong></div><p>Shipping and applicable fees are calculated at checkout.</p><button className="button button-dark" onClick={startCheckout}>PROCEED TO CHECKOUT <ArrowRight size={15}/></button><button className="continue-link" onClick={()=>setDrawer('')}>CONTINUE SHOPPING</button></div></>}</>}
      {drawer==='account' && <AccountPanel configured={supabaseConfigured} customer={customer} customerProfile={customerProfile} profileError={profileError} mode={authMode} setMode={changeAuthMode} values={{ email, password, name: registrationName, phone: registrationPhone, address: registrationAddress }} setField={(k, v) => ({ email: setEmail, password: setPassword, name: setRegistrationName, phone: setRegistrationPhone, address: setRegistrationAddress })[k](v)} busy={authBusy} message={authMessage} tone={authTone} onSubmit={submitAuth} pendingEmail={pendingEmail} clearPending={() => { setPendingEmail(''); showAuth('') }} onResend={resendConfirmation} onSignOut={signOutCustomer} onOpenOrders={loadMyOrders} ordersBusy={ordersBusy} onOpenWishlist={() => setDrawer('wishlist')} onOpenCart={() => setDrawer('cart')} wishCount={wishlist.length} cartCount={cartCount} />}
      {drawer==='orders' && <div className="orders-panel">{ordersError && <p className="preview-note" role="alert">{ordersError}</p>}{ordersBusy?<p>Loading your orders…</p>:orders.length===0?<div className="drawer-empty"><PackageCheck size={32}/><h3>No orders yet.</h3><p>Your confirmed store orders will appear here.</p><button className="button button-dark" onClick={()=>setDrawer('')}>CONTINUE SHOPPING <ArrowRight size={14}/></button></div>:orders.map(order=><article className="order-card" key={order.transaction_id}><div className="order-card-head"><div><small>{order.order_reference || 'ONLINE ORDER'}</small><strong>{money(order.total_amount)}</strong></div><span className={`order-status status-${String(order.status||'pending').toLowerCase()}`}>{order.status}</span></div><p>{new Date(order.created_at).toLocaleDateString('en-PH',{year:'numeric',month:'short',day:'numeric'})} · {order.items?.length || 0} item(s)</p><div className="order-card-items">{(order.items||[]).map((item,i)=><div key={`${order.transaction_id}-${i}`}><span>{item.quantity} × {item.product_name}{item.size ? ` (${item.size})` : ''}</span><strong>{money(item.subtotal)}</strong></div>)}</div><small>Payment: {order.payment?.payment_status || 'pending'} · {order.payment?.payment_method || 'To be confirmed'}</small></article>)}</div>}
      {drawer==='checkout' && <div className="checkout-panel">{orderPlaced?<div className="drawer-empty"><div className="signed-in-mark"><Check size={22}/></div><h3>Order received.</h3><p>Your order has been recorded. Payment is pending and will be confirmed by the store.</p>{placedOrder?.order_reference && <p className="order-reference">{placedOrder.order_reference}</p>}<p className="preview-note">Total: {money(placedOrder?.total_amount || 0)}</p><button className="button button-dark" onClick={()=>{setOrderPlaced(false);setDrawer('orders');loadMyOrders()}}>VIEW MY ORDERS <ArrowRight size={14}/></button><button className="continue-link" onClick={()=>{setOrderPlaced(false);setDrawer('')}}>BACK TO STORE</button></div>:<><div className="checkout-steps"><span className={checkoutStep===1?'step-current':''}>01 · CONTACT</span><span className={checkoutStep===2?'step-current':''}>02 · DELIVERY</span><span className={checkoutStep===3?'step-current':''}>03 · REVIEW</span></div>{checkoutStep===1?<form className="checkout-form" onSubmit={e=>{e.preventDefault();setCheckoutStep(2)}}><h3>Where can we reach you?</h3><label>Email address<input type="email" value={customer?.email||''} readOnly/></label><label>Full name<input value={checkoutForm.fullName} onChange={e=>setCheckoutForm(v=>({...v,fullName:e.target.value}))} required placeholder="Your full name"/></label><label>Mobile number<input type="tel" value={checkoutForm.phone} onChange={e=>setCheckoutForm(v=>({...v,phone:e.target.value}))} required placeholder="09XX XXX XXXX"/></label><button className="button button-dark">CONTINUE TO DELIVERY <ArrowRight size={14}/></button></form>:checkoutStep===2?<form className="checkout-form" onSubmit={e=>{e.preventDefault();setCheckoutStep(3)}}><h3>Where should we send it?</h3><label>House / unit and street<input value={checkoutForm.address} onChange={e=>setCheckoutForm(v=>({...v,address:e.target.value}))} required placeholder="House / unit, street"/></label><label>Barangay<input value={checkoutForm.barangay} onChange={e=>setCheckoutForm(v=>({...v,barangay:e.target.value}))} required placeholder="Barangay"/></label><div className="two-fields"><label>City<input value={checkoutForm.city} onChange={e=>setCheckoutForm(v=>({...v,city:e.target.value}))} required placeholder="City"/></label><label>Postal code<input value={checkoutForm.postalCode} onChange={e=>setCheckoutForm(v=>({...v,postalCode:e.target.value}))} required placeholder="Postal code"/></label></div><label>Delivery notes <input value={checkoutForm.notes} onChange={e=>setCheckoutForm(v=>({...v,notes:e.target.value}))} placeholder="Optional"/></label><button className="button button-dark">REVIEW ORDER <ArrowRight size={14}/></button><button type="button" className="continue-link" onClick={()=>setCheckoutStep(1)}>BACK</button></form>:<div className="checkout-form"><h3>Review your order</h3>{cart.map(x=><div className="review-line" key={`${x.id}-${x.size}`}><span>{x.qty} × {x.name} ({x.size})</span><strong>{money(x.qty*x.price)}</strong></div>)}<div className="review-total"><span>Estimated subtotal</span><strong>{money(subtotal)}</strong></div><p className="preview-note">The database rechecks product prices and stock when you submit. Payment is not collected online; the store will confirm the payment method and order.</p><button className="button button-dark" disabled={placeOrderBusy || catalogState!=='live'} onClick={placeCustomerOrder}>{placeOrderBusy?'PLACING ORDER…':'PLACE ORDER'} <ArrowRight size={14}/></button><button className="continue-link" onClick={()=>setCheckoutStep(2)}>BACK TO DELIVERY</button></div>}</>}</div>}

    </aside></div>}
  </div>
}

export default App
