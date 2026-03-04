import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { ShoppingCart, Menu, X, Plus, Minus } from 'lucide-react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// --- AI Image Component ---
function AIImage({ prompt, className, alt, aspectRatio = "1:1" }: { prompt: string, className?: string, alt?: string, aspectRatio?: "1:1" | "16:9" | "3:4" | "4:3" | "9:16" }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function fetchImage() {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [{ text: prompt }],
          },
          config: {
            imageConfig: {
              aspectRatio,
              imageSize: "1K"
            }
          }
        });
        
        for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            const base64EncodeString = part.inlineData.data;
            if (isMounted) {
              setImageUrl(`data:image/png;base64,${base64EncodeString}`);
              setLoading(false);
            }
            return;
          }
        }
        throw new Error("No image data found");
      } catch (err) {
        console.error("Failed to generate image:", err);
        if (isMounted) {
          setError(true);
          setLoading(false);
        }
      }
    }
    fetchImage();
    return () => { isMounted = false; };
  }, [prompt, aspectRatio]);

  if (loading) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-[#4CAF73]/20 to-[#A8D5B5]/20 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#4CAF73]"></div>
      </div>
    );
  }

  if (error || !imageUrl) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-[#4CAF73]/30 to-[#A8D5B5]/30 ${className}`}>
        <span className="text-4xl">🌿</span>
      </div>
    );
  }

  return <img src={imageUrl} alt={alt || "Generated image"} className={className} referrerPolicy="no-referrer" loading="lazy" />;
}

// --- Data ---
const products = [
  {
    id: 1,
    name: "Cucumbers",
    price: 2.50,
    unit: "kg",
    desc: "Crisp, refreshing, and locally grown. Perfect for salads, pickling, or eating straight from the garden.",
    prompt: "Three fresh cucumbers with glistening water droplets resting on a natural rustic wooden surface. Bright tropical green leaves in background. Warm food photography lighting. Appetizing, photorealistic."
  },
  {
    id: 2,
    name: "Lettuce (Green)",
    price: 1.50,
    unit: "head",
    desc: "Soft, leafy, and full of vitamins. A garden staple for the freshest salads.",
    prompt: "A fresh whole head of green lettuce with vibrant crisp leaves and water droplets. Wooden surface. Soft natural light. Food photography quality. Photorealistic."
  },
  {
    id: 3,
    name: "Long Beans",
    price: 3.00,
    unit: "kg",
    desc: "Tender and sweet, harvested young for best flavour. Excellent stir-fried, steamed, or in a curry.",
    prompt: "A generous bundle of fresh long beans tied together, resting on a rustic wooden table. Lush green leaves around them. Warm golden light. Appetizing food photography."
  },
  {
    id: 4,
    name: "Broad Beans",
    price: 3.50,
    unit: "kg",
    desc: "Hearty and rich in protein. Beautiful in soups, stews, or lightly seasoned as a side dish.",
    prompt: "Fresh broad bean pods on a wooden surface, some open to reveal plump green beans inside. Tropical leaves background. Natural warm light. Food photography."
  },
  {
    id: 5,
    name: "Tomatoes",
    price: 4.00,
    unit: "kg",
    desc: "Vine-ripened and bursting with natural sweetness. Versatile and essential in every kitchen.",
    prompt: "A cluster of vine-ripened red tomatoes with green stems still attached. Water droplets. Rustic wooden surface. Warm food photography. Rich vivid red colour."
  },
  {
    id: 6,
    name: "English Cabbage",
    price: 2.00,
    unit: "head",
    desc: "Tightly packed and deeply nutritious. A kitchen classic that belongs in every weekly shop.",
    prompt: "A firm, round green English cabbage head with tightly packed crisp leaves. Water droplets on leaves. Wooden surface. Soft natural light. Photorealistic food photography."
  },
  {
    id: 7,
    name: "Chinese Cabbage (Bok Choy)",
    price: 2.00,
    unit: "head",
    desc: "Delicate leaves with a mild, fresh flavour. Perfect for stir-fries and Asian-inspired dishes.",
    prompt: "Fresh bok choy / Chinese cabbage with bright glossy green leaves and white stems. Water droplets. Rustic wooden surface. Clean, fresh food photography lighting. Photorealistic."
  }
];

// --- Main App Component ---
export default function App() {
  const [activePage, setActivePage] = useState('home');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cart, setCart] = useState<{product: typeof products[0], quantity: number}[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Scroll reveal hook
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
        }
      });
    }, { threshold: 0.15 });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [activePage]);

  // Toast auto-dismiss
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const addToCart = (product: typeof products[0]) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product, quantity: 1 }];
    });
    setToast(`✓ ${product.name} added to cart!`);
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.product.id === productId) {
        const newQuantity = Math.max(0, item.quantity + delta);
        return { ...item, quantity: newQuantity };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleOrderEnquiry = () => {
    const itemsList = cart.map(item => `${item.quantity}x ${item.product.name} - $${(item.product.price * item.quantity).toFixed(2)}`).join('%0D%0A');
    const body = `Hi Milly's Nature Emporium,%0D%0A%0D%0AI would like to make an order enquiry for the following items:%0D%0A%0D%0A${itemsList}%0D%0A%0D%0ATotal: $${cartTotal.toFixed(2)} FJD%0D%0A%0D%0APlease let me know about availability and pickup.%0D%0A%0D%0AThank you!`;
    window.location.href = `mailto:navareafarm@gmail.com?subject=Order Enquiry&body=${body}`;
  };

  const handleContactSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name');
    const email = formData.get('email');
    const message = formData.get('message');
    const body = `Name: ${name}%0D%0AEmail: ${email}%0D%0A%0D%0AMessage:%0D%0A${message}`;
    window.location.href = `mailto:navareafarm@gmail.com?subject=Contact Form Submission&body=${body}`;
  };

  const NavLinks = () => (
    <>
      {['home', 'about', 'stall', 'contact'].map(page => (
        <button
          key={page}
          onClick={() => { setActivePage(page); setIsMobileMenuOpen(false); window.scrollTo(0,0); }}
          className={`capitalize text-sm font-semibold tracking-wide transition-colors ${activePage === page ? 'text-[var(--color-gold)] border-b-2 border-[var(--color-gold)]' : 'text-white hover:text-[var(--color-accent)]'}`}
        >
          {page === 'stall' ? 'Food Stall' : page.replace('-', ' ')}
        </button>
      ))}
    </>
  );

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[var(--color-bg)] text-[var(--color-dark)]">
      {/* --- Navigation --- */}
      <nav className="sticky top-0 z-50 bg-[#4CAF73]/95 backdrop-blur-sm shadow-md text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center cursor-pointer" onClick={() => setActivePage('home')}>
              <span className="text-2xl mr-2">🌿</span>
              <span className="font-serif text-xl font-bold tracking-wide">Milly's Nature Emporium</span>
            </div>
            
            {/* Desktop Nav */}
            <div className="hidden md:flex items-center space-x-8">
              <NavLinks />
              <button onClick={() => setIsCartOpen(true)} className="relative p-2 hover:bg-white/10 rounded-full transition-colors">
                <ShoppingCart size={24} />
                {cartCount > 0 && (
                  <span className="absolute top-0 right-0 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center transform translate-x-1 -translate-y-1">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>

            {/* Mobile Nav Toggle */}
            <div className="md:hidden flex items-center space-x-4">
              <button onClick={() => setIsCartOpen(true)} className="relative p-2">
                <ShoppingCart size={24} />
                {cartCount > 0 && (
                  <span className="absolute top-0 right-0 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center transform translate-x-1 -translate-y-1">
                    {cartCount}
                  </span>
                )}
              </button>
              <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2">
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>
        
        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-[#2C5F2E] px-4 pt-2 pb-4 space-y-4 flex flex-col">
            <NavLinks />
          </div>
        )}
      </nav>

      {/* --- Toast Notification --- */}
      <div className={`fixed top-20 right-4 z-50 bg-white border-l-4 border-[#4CAF73] shadow-lg rounded p-4 transition-transform duration-300 ${toast ? 'translate-x-0' : 'translate-x-[150%]'}`}>
        <p className="text-[#2C5F2E] font-semibold">{toast}</p>
      </div>

      {/* --- Cart Drawer --- */}
      <div className={`fixed inset-0 bg-black/50 z-50 transition-opacity duration-300 ${isCartOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setIsCartOpen(false)}>
        <div className={`absolute top-0 right-0 w-full max-w-md h-full bg-white shadow-2xl flex flex-col transition-transform duration-300 ${isCartOpen ? 'translate-x-0' : 'translate-x-full'}`} onClick={e => e.stopPropagation()}>
          <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-[#F4FBF4]">
            <h2 className="font-serif text-2xl text-[#2C5F2E] font-bold">Your Cart</h2>
            <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-gray-200 rounded-full"><X size={24} /></button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6">
            {cart.length === 0 ? (
              <div className="text-center text-gray-500 mt-10">
                <ShoppingCart size={48} className="mx-auto mb-4 opacity-20" />
                <p>Your cart is empty.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {cart.map(item => (
                  <div key={item.product.id} className="flex justify-between items-center border-b border-gray-100 pb-4">
                    <div>
                      <h3 className="font-serif font-bold text-lg">{item.product.name}</h3>
                      <p className="text-sm text-gray-500">${item.product.price.toFixed(2)} / {item.product.unit}</p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <button onClick={() => updateQuantity(item.product.id, -1)} className="p-1 bg-gray-100 rounded-full hover:bg-gray-200"><Minus size={16} /></button>
                      <span className="w-6 text-center font-semibold">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.product.id, 1)} className="p-1 bg-gray-100 rounded-full hover:bg-gray-200"><Plus size={16} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {cart.length > 0 && (
            <div className="p-6 border-t border-gray-100 bg-gray-50">
              <div className="flex justify-between items-center mb-6">
                <span className="text-lg font-semibold">Total</span>
                <span className="text-2xl font-bold text-[#2C5F2E]">${cartTotal.toFixed(2)} FJD</span>
              </div>
              <button onClick={handleOrderEnquiry} className="w-full py-4 bg-[#D4A853] text-black font-bold rounded-lg btn-hover text-lg">
                Send Order Enquiry
              </button>
            </div>
          )}
        </div>
      </div>

      {/* --- Main Content --- */}
      <main className="flex-grow">
        
        {/* === PAGE 1: HOME === */}
        {activePage === 'home' && (
          <div className="animate-fade-in">
            {/* Hero Section */}
            <section className="relative h-[calc(100vh-64px)] w-full overflow-hidden flex items-center justify-center">
              <div className="absolute inset-0 z-0">
                <AIImage 
                  prompt="A vast lush tropical farm at sunrise with golden hour lighting. Rows of healthy green vegetable crops stretch far into the distance. Warm golden sunlight streams dramatically across the landscape from the horizon. A rustic wooden sign in the foreground reads 'Milly's Nature Emporium'. Misty green mountains visible in the background. Photorealistic, cinematic wide shot, 16:9 aspect ratio, vibrant colours." 
                  aspectRatio="16:9"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
              </div>
              
              <div className="relative z-10 text-center px-4 max-w-4xl mx-auto mt-20">
                <h1 className="text-5xl md:text-7xl font-serif text-white font-bold mb-6 drop-shadow-lg leading-tight">
                  Welcome to Milly's Nature Emporium
                </h1>
                <p className="text-xl md:text-2xl text-white mb-10 drop-shadow-md font-light">
                  Harvested fresh. Grown with love. From our garden in Bagata to your table.
                </p>
                <button 
                  onClick={() => setActivePage('stall')}
                  className="bg-[#D4A853] text-black px-8 py-4 rounded-full font-bold text-lg btn-hover shadow-xl"
                >
                  Shop the Stall
                </button>
              </div>
            </section>

            {/* Features Strip */}
            <section className="bg-[#A8D5B5]/30 py-16">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                  <div className="reveal p-6">
                    <div className="text-4xl mb-4">🌱</div>
                    <h3 className="font-serif text-2xl font-bold text-[#2C5F2E] mb-3">Garden Fresh</h3>
                    <p className="text-gray-700">Picked at peak ripeness, never sitting on a shelf.</p>
                  </div>
                  <div className="reveal p-6" style={{transitionDelay: '100ms'}}>
                    <div className="text-4xl mb-4">🤝</div>
                    <h3 className="font-serif text-2xl font-bold text-[#2C5F2E] mb-3">Family Grown</h3>
                    <p className="text-gray-700">Every vegetable tended by hand with care.</p>
                  </div>
                  <div className="reveal p-6" style={{transitionDelay: '200ms'}}>
                    <div className="text-4xl mb-4">🌍</div>
                    <h3 className="font-serif text-2xl font-bold text-[#2C5F2E] mb-3">Chemical Free</h3>
                    <p className="text-gray-700">Natural farming. No shortcuts. Just good food.</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Seasonal Picks Teaser */}
            <section className="py-20 bg-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <h2 className="font-serif text-4xl font-bold text-[#2C5F2E] mb-12 reveal">What's Growing This Season</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
                  {[products[0], products[4], products[2]].map((product, idx) => (
                    <div key={product.id} className="bg-white rounded-xl border border-[#A8D5B5] shadow-sm overflow-hidden card-hover reveal text-left" style={{transitionDelay: `${idx * 100}ms`}}>
                      <div className="h-[220px] w-full bg-gray-100">
                        <AIImage prompt={product.prompt} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-6">
                        <h3 className="font-serif text-xl font-bold text-[#2C5F2E] mb-2">{product.name}</h3>
                        <p className="text-gray-500 text-sm mb-4 line-clamp-2">{product.desc}</p>
                        <div className="inline-block bg-[#F4FBF4] text-[#4CAF73] font-bold px-3 py-1 rounded-full text-sm">
                          ${product.price.toFixed(2)} / {product.unit}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                <button 
                  onClick={() => setActivePage('stall')}
                  className="inline-flex items-center text-[#2C5F2E] font-bold text-lg hover:text-[#4CAF73] transition-colors reveal"
                >
                  View Full Stall <span className="ml-2">→</span>
                </button>
              </div>
            </section>
          </div>
        )}

        {/* === PAGE 2: ABOUT US === */}
        {activePage === 'about' && (
          <div className="animate-fade-in py-16 md:py-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              
              <div className="text-center mb-16 reveal">
                <h1 className="font-serif text-4xl md:text-5xl font-bold text-[#2C5F2E] mb-4">Our Story — From Seed to Soul</h1>
                <div className="w-24 h-1 bg-[#D4A853] mx-auto rounded-full"></div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-24">
                <div className="reveal prose prose-lg text-gray-700">
                  <p className="mb-6">
                    At Milly's Nature Emporium, every vegetable tells a story — the story of a family who refused to accept a world drowning in processed food. This is a family project, elevated from our beloved family farm in Bagata, nestled in the hills of Wailevu East, Cakaudrove, Fiji.
                  </p>
                  <p className="mb-6">
                    We always dreamed of planting healthy foods and sharing that love with a world inundated with processed junk. Here in Bagata, the soil is rich, the air is clean, and the rain comes on time. We don't need chemicals to grow — nature provides, and we simply steward it.
                  </p>
                  <p className="mb-6">
                    From long beans stretching up their trellises to broad beans filling their pods with patience, from crisp cucumbers glistening with morning dew to round tomatoes reddening in the afternoon sun — our garden is alive, breathing, and generous.
                  </p>
                  <p className="mb-6">
                    We started small. A few rows. Some seeds. A dream. Now the Emporium is our way of saying to the world: there is another way to eat. A fresher way. A truer way. A way rooted in the earth and in family.
                  </p>
                  <p className="font-serif text-2xl text-[#2C5F2E] italic mt-8">
                    Come taste the difference. We think you'll feel it.
                  </p>
                </div>
                <div className="reveal h-[500px] rounded-2xl overflow-hidden shadow-2xl">
                  <AIImage 
                    prompt="A warm, candid photograph of a Fijian family — parents and children — working together with joy in a lush, thriving vegetable garden. Tropical setting with green hills in the background. Warm golden afternoon light. Realistic, heartwarming, magazine editorial quality. Natural colours."
                    aspectRatio="3:4"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#A8D5B5]/50 reveal">
                  <div className="text-4xl mb-4">🌿</div>
                  <h3 className="font-serif text-2xl font-bold text-[#2C5F2E] mb-3">Purity</h3>
                  <p className="text-gray-600">We grow without chemicals. What you buy is exactly what nature intended.</p>
                </div>
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#A8D5B5]/50 reveal" style={{transitionDelay: '100ms'}}>
                  <div className="text-4xl mb-4">🤲</div>
                  <h3 className="font-serif text-2xl font-bold text-[#2C5F2E] mb-3">Community</h3>
                  <p className="text-gray-600">This farm feeds families. Every purchase supports real people in Bagata.</p>
                </div>
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#A8D5B5]/50 reveal" style={{transitionDelay: '200ms'}}>
                  <div className="text-4xl mb-4">♻️</div>
                  <h3 className="font-serif text-2xl font-bold text-[#2C5F2E] mb-3">Sustainability</h3>
                  <p className="text-gray-600">We work with the earth, not against it. Future generations depend on what we do today.</p>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* === PAGE 3: FOOD STALL === */}
        {activePage === 'stall' && (
          <div className="animate-fade-in py-16 md:py-24 bg-[#F4FBF4]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              
              <div className="text-center mb-16 reveal">
                <h1 className="font-serif text-4xl md:text-5xl font-bold text-[#2C5F2E] mb-4">The Stall — Fresh Picks, Honest Prices</h1>
                <p className="text-lg text-gray-600">All produce harvested from Navarea Farm, Bagata. Prices in FJD (Fijian Dollars).</p>
                <div className="w-24 h-1 bg-[#D4A853] mx-auto rounded-full mt-6"></div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {products.map((product, idx) => (
                  <div key={product.id} className="bg-white rounded-xl border border-[#A8D5B5] shadow-sm overflow-hidden card-hover flex flex-col reveal" style={{transitionDelay: `${(idx % 3) * 100}ms`}}>
                    <div className="h-[220px] w-full bg-gray-100 relative">
                      <AIImage prompt={product.prompt} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-6 flex-grow flex flex-col">
                      <h3 className="font-serif text-2xl font-bold text-[#2C5F2E] mb-2">{product.name}</h3>
                      <p className="text-[#555] text-sm mb-6 flex-grow">{product.desc}</p>
                      
                      <div className="flex items-center justify-between mb-6">
                        <div className="bg-[#F4FBF4] text-[#4CAF73] font-bold px-4 py-2 rounded-full text-sm border border-[#4CAF73]/20">
                          ${product.price.toFixed(2)} / per {product.unit}
                        </div>
                      </div>
                      
                      <button 
                        onClick={() => addToCart(product)}
                        className="w-full py-3 bg-[#4CAF73] text-white font-bold rounded-lg btn-hover flex items-center justify-center"
                      >
                        <ShoppingCart size={18} className="mr-2" />
                        Add to Cart
                      </button>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </div>
        )}

        {/* === PAGE 4: CONTACT === */}
        {activePage === 'contact' && (
          <div className="animate-fade-in">
            {/* Upper Section */}
            <section className="py-16 md:py-24 bg-[#F4FBF4]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <h1 className="font-serif text-4xl md:text-5xl font-bold text-[#2C5F2E] mb-8 reveal">Get in Touch</h1>
                <p className="text-xl text-gray-700 max-w-3xl mx-auto mb-16 reveal">
                  Have a question about availability? Want to arrange a pickup directly from the farm? We'd love to hear from you. We're a family operation, so every message goes straight to us.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <a href="mailto:navareafarm@gmail.com" className="bg-white p-8 rounded-2xl shadow-sm border border-[#A8D5B5]/50 card-hover reveal">
                    <div className="text-4xl mb-4">📧</div>
                    <h3 className="font-bold text-lg text-[#2C5F2E] mb-2">Email</h3>
                    <p className="text-gray-600">navareafarm@gmail.com</p>
                  </a>
                  <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#A8D5B5]/50 card-hover reveal" style={{transitionDelay: '100ms'}}>
                    <div className="text-4xl mb-4">📞</div>
                    <h3 className="font-bold text-lg text-[#2C5F2E] mb-2">Phone</h3>
                    <p className="text-gray-600">7630785</p>
                  </div>
                  <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#A8D5B5]/50 card-hover reveal" style={{transitionDelay: '200ms'}}>
                    <div className="text-4xl mb-4">📍</div>
                    <h3 className="font-bold text-lg text-[#2C5F2E] mb-2">Address</h3>
                    <p className="text-gray-600">Navarea Farm, Bagata, Wailevu East, Cakaudrove, Fiji</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Lower Section - MANDATORY BLACK BG */}
            <section className="py-16 md:py-24" style={{ backgroundColor: '#0D0D0D', color: '#FFFFFF' }}>
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16 reveal">
                  <h2 className="font-serif text-4xl font-bold mb-4">Find Us at the Farm</h2>
                  <p className="text-gray-400 text-lg">We're located in beautiful Bagata, Wailevu East — come see where your food grows.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
                  <div className="reveal">
                    <ul className="space-y-6 mb-12">
                      <li className="flex items-center text-lg">
                        <span className="text-[#D4A853] mr-4 text-2xl">📧</span>
                        <a href="mailto:navareafarm@gmail.com" className="hover:text-[#D4A853] transition-colors">navareafarm@gmail.com</a>
                      </li>
                      <li className="flex items-center text-lg">
                        <span className="text-[#D4A853] mr-4 text-2xl">📞</span>
                        <span>7630785</span>
                      </li>
                      <li className="flex items-start text-lg">
                        <span className="text-[#D4A853] mr-4 text-2xl mt-1">📍</span>
                        <span>Navarea Farm, Bagata,<br/>Wailevu East, Cakaudrove, Fiji</span>
                      </li>
                    </ul>

                    <iframe
                      src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d60000!2d179.45!3d-16.55!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6e0cad9a1f456789%3A0xabcdef1234567890!2sBagata%2C%20Wailevu%2C%20Fiji!5e0!3m2!1sen!2sfj!4v1700000000000!5m2!1sen!2sfj"
                      width="100%"
                      height="400"
                      style={{ border: 0, borderRadius: '12px', marginTop: '24px' }}
                      allowFullScreen={false}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      title="Navarea Farm Location"
                    ></iframe>
                  </div>

                  <div className="reveal">
                    <form onSubmit={handleContactSubmit} className="bg-[#1A1A1A] p-8 rounded-2xl border border-gray-800">
                      <h3 className="font-serif text-2xl font-bold mb-6 text-[#D4A853]">Send a Message</h3>
                      
                      <div className="space-y-6">
                        <div>
                          <label htmlFor="name" className="block text-sm font-medium text-gray-400 mb-2">Name</label>
                          <input 
                            type="text" 
                            id="name" 
                            name="name" 
                            required
                            className="w-full bg-[#0D0D0D] border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#4CAF73] focus:ring-1 focus:ring-[#4CAF73] transition-colors"
                          />
                        </div>
                        
                        <div>
                          <label htmlFor="email" className="block text-sm font-medium text-gray-400 mb-2">Email</label>
                          <input 
                            type="email" 
                            id="email" 
                            name="email" 
                            required
                            className="w-full bg-[#0D0D0D] border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#4CAF73] focus:ring-1 focus:ring-[#4CAF73] transition-colors"
                          />
                        </div>
                        
                        <div>
                          <label htmlFor="message" className="block text-sm font-medium text-gray-400 mb-2">Message</label>
                          <textarea 
                            id="message" 
                            name="message" 
                            rows={5}
                            required
                            className="w-full bg-[#0D0D0D] border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#4CAF73] focus:ring-1 focus:ring-[#4CAF73] transition-colors resize-none"
                          ></textarea>
                        </div>
                        
                        <button 
                          type="submit"
                          className="w-full bg-[#D4A853] text-black font-bold py-4 rounded-lg btn-hover text-lg mt-4"
                        >
                          Send Message
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

      </main>

      {/* --- Footer --- */}
      <footer className="bg-[#0D0D0D] text-white pt-16 pb-8 border-t-4 border-[#4CAF73]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
            <div>
              <div className="flex items-center mb-4">
                <span className="text-2xl mr-2">🌿</span>
                <span className="font-serif text-2xl font-bold">Milly's Nature Emporium</span>
              </div>
              <p className="text-gray-400 italic">Fresh from the Earth. Straight to Your Table.</p>
            </div>
            
            <div>
              <h4 className="font-bold text-lg mb-4 text-[#D4A853]">Quick Links</h4>
              <ul className="space-y-2">
                {['home', 'about', 'stall', 'contact'].map(page => (
                  <li key={page}>
                    <button 
                      onClick={() => { setActivePage(page); window.scrollTo(0,0); }}
                      className="text-gray-400 hover:text-white capitalize transition-colors"
                    >
                      {page === 'stall' ? 'Food Stall' : page.replace('-', ' ')}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold text-lg mb-4 text-[#D4A853]">Follow Us</h4>
              <div className="flex space-x-4">
                <a href="#" className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center hover:bg-[#4CAF73] transition-colors text-xl">📘</a>
                <a href="#" className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center hover:bg-[#4CAF73] transition-colors text-xl">📸</a>
              </div>
            </div>
          </div>
          
          <div className="border-t border-gray-800 pt-8 text-center text-sm text-gray-500">
            <p>© 2025 Milly's Nature Emporium. Grown with ❤️ in Bagata, Fiji.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
