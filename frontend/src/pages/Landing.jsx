import React, { useState, useEffect } from 'react';
import Logo from '../assets/MilkCoLogo.png'; 
import { useNavigate } from 'react-router-dom';


import { ChevronDown, ChevronLeft, ChevronRight, MessageCircle, Mail, Phone, MapPin, Menu, X } from 'lucide-react';

const Landing = () => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  const navigate = useNavigate();

  const profileOptions = [
    'Seller',
    'Admin', 
    'Manager',
    'Farmer',
    'Collector',
    'Delivery Person'
  ];

  const slides = [
  {
    title: "Farm Fresh Excellence",
    subtitle: "Sustainably sourced from happy, healthy cows",
    image: "Collector.jpg",
  },
  {
    title: "Premium Quality Dairy",
    subtitle: "From our family farm to your family table",
    image: "Factory.jpg",
  },
  {
    title: "Natural & Nutritious",
    subtitle: "Rich in calcium and essential nutrients for healthy living",
    image: "Cows.png",
  },
  {
    title: "Trusted Quality Since 1990",
    subtitle: "Three generations of dairy farming excellence",
    image: "Family.jpeg",
  },
];


  const products = [
  {
    name: "MilkCo Milk",
    description: "Fresh, pure milk from grass-fed cows. Rich in nutrients and calcium for a healthy lifestyle. Available in whole, 2%, and skim varieties.",
    image: "/Milk.jpeg", 
  },
  {
    name: "MilkCo Ice Cream",
    description: "Premium ice cream made with fresh cream and natural ingredients. Available in vanilla, chocolate, strawberry, and seasonal flavors.",
    image: "/Milcoice.png", 
  },
  {
    name: "MilkCo Yogurt", 
    description: "Creamy, probiotic-rich yogurt that supports digestive health. Made from the finest quality milk with live active cultures.",
    image: "/Yogurt.png", 
  }
];


  // Auto-advance slideshow
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goToSlide = (index) => {
    setCurrentSlide(index);
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setIsProfileOpen(false);
      setIsMobileMenuOpen(false);
    };
    
    if (isProfileOpen || isMobileMenuOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isProfileOpen, isMobileMenuOpen]);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-blue-900 shadow-md sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center space-x-1">
              
                <img src={Logo} alt="MilkCo Logo" className="w-10 h-10 object-contain" />
              
              <span className="text-xl font-bold text-white">MilkCo</span>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-8">
              <a href="#home" className="text-white hover:text-gray-300 transition-colors font-medium">Home</a>
              <a href="#about" className="text-white hover:text-gray-300 transition-colors font-medium">About Us</a>
              <a href="#news" className="text-white hover:text-gray-300 transition-colors font-medium">News</a>
              <a href="#contact" className="text-white hover:text-gray-300 transition-colors font-medium">Contact Us</a>
              <a href="#products" className="text-white hover:text-gray-300 transition-colors font-medium">Product</a>
            </nav>

            {/* Profile Dropdown & Mobile Menu */}
            <div className="flex items-center space-x-4">
              {/* Profile Dropdown */}
              <button className="py-2 px-3 text-white hover:text-gray-300 font-bold cursor-pointer rounded-lg" onClick={()=>navigate("/login")}>Login</button>
              <button className="py-2 px-3 text-white hover:text-gray-300 font-bold cursor-pointer rounded-lg" onClick={()=>navigate("/signup")}>Signup</button>


              {/* Mobile Menu Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMobileMenuOpen(!isMobileMenuOpen);
                }}
                className="lg:hidden text-white hover:text-gray-300"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          {isMobileMenuOpen && (
            <div className="lg:hidden border-t border-gray-200 py-4">
              <nav className="flex flex-col space-y-4">
                <a href="#home" className="text-white hover:text-gray-300 transition-colors font-medium">Home</a>
                <a href="#about" className="text-white hover:text-gray-300 transition-colors font-medium">About Us</a>
                <a href="#news" className="text-white hover:text-gray-300 transition-colors font-medium">News</a>
                <a href="#contact" className="text-white hover:text-gray-300 transition-colors font-medium">Contact Us</a>
                <a href="#products" className="text-white hover:text-gray-300 transition-colors font-medium">Product</a>
              </nav>
            </div>
          )}
        </div>
      </header>

      <section id="home" className="relative h-96 md:h-[500px] overflow-hidden">
  {slides.map((slide, index) => (
    <div
      key={index}
      className={`absolute inset-0 transition-opacity duration-1000 ${
        index === currentSlide ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="absolute bg-blue-950 w-full h-full opacity-45"></div>
      <div
        className="w-full h-full bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${slide.image})` }}
      >
        <div className="relative h-full flex items-center justify-center text-center text-white px-4">
          <div className="max-w-4xl">
            <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold mb-4 leading-tight">
              {slide.title}
            </h1>
            <p className="text-lg md:text-xl lg:text-2xl mb-8 max-w-3xl mx-auto leading-relaxed">
              {slide.subtitle}
            </p>
            <button className="bg-blue-700 hover:bg-blue-600 text-white px-8 py-3 rounded-full text-lg font-semibold transition-colors">
              Discover Our Products  
            </button>
          </div>
        </div>
      </div>
    </div>
  ))}
</section>

        {/* Navigation Buttons */}
        <button
          onClick={prevSlide}
          className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 hover:bg-opacity-75 text-white p-2 rounded-full transition-all"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          onClick={nextSlide}
          className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 hover:bg-opacity-75 text-white p-2 rounded-full transition-all"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        {/* Slide Indicators */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`w-3 h-3 rounded-full transition-all ${
                index === currentSlide ? 'bg-white' : 'bg-white bg-opacity-50'
              }`}
            ></button>
          ))}
        </div>
     

      {/* About Us Section */}
      <section id="about" className="py-16 bg-gray-50">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-blue-900 mb-8">About MilkCo</h2>
          <div className="max-w-4xl mx-auto">
            <p className="text-gray-600 text-lg leading-relaxed mb-6">
              At MilkCo, we've been delivering fresh, high-quality dairy products for three generations. 
              Our commitment to sustainable farming practices and animal welfare ensures that every glass 
              of milk, scoop of ice cream, and spoonful of yogurt meets the highest standards of purity and taste

            </p>
            <p className="text-gray-600 text-lg leading-relaxed mb-6">
              Founded in 1990, our family-owned business has grown from a small local dairy farm to a 
              trusted name in premium dairy products. We believe in treating our cows with the utmost 
              care and respect, providing them with spacious pastures, nutritious feed, and regular 
              veterinary care.
            </p>
            <p className="text-gray-600 text-lg leading-relaxed">
              Our state-of-the-art processing facilities ensure that every product maintains its natural 
              goodness from farm to table, bringing you and your family the freshest, most nutritious 
              dairy products available.
            </p>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section id="products" className="py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-blue-900 mb-4">Our Premium Products</h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Discover our range of fresh, high-quality dairy products crafted with care and 
              delivered with love. Each product represents our commitment to excellence.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {products.map((product, index) => (
              <div key={index} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
                {/* Product Image */}
                <div 
                  className="h-64 bg-cover bg-center bg-no-repeat" 
                  style={{ backgroundImage: `url(${product.image})` }}
                ></div>
                
                {/* Product Content */}
                <div className="p-6">
                  <h3 className="text-xl font-bold text-blue-900 mb-3">{product.name}</h3>
                  <p className="text-gray-600 leading-relaxed mb-4">{product.description}</p>
                  <button className="bg-blue-900 hover:bg-blue-800 text-white px-6 py-2 rounded-full transition-colors font-medium shadow-md hover:shadow-lg"
                          onClick={() => navigate('/Product')}>
                    Learn More
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Floating Feedback Button */}
      <button className="fixed bottom-6 right-6 bg-blue-900 hover:bg-blue-800 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all z-40 group">
        <MessageCircle className="w-6 h-6" />
        <span className="absolute right-full mr-3 top-1/2 transform -translate-y-1/2 bg-gray-800 text-white px-3 py-1 rounded text-sm opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
          Feedback
        </span>
      </button>

      {/* Footer */}
      <footer id="contact" className="bg-blue-900 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Brand */}
            <div>
              <div className="flex items-center space-x-3 mb-4">
                
                  <img src={Logo} alt="MilkCo Logo" className="w-10 h-10 object-contain" />
               
                <span className="text-xl font-bold">MilkCo</span>
              </div>
              <p className="text-white leading-relaxed mb-4">
                Fresh, quality dairy products from our family farms to your 
                table. Three generations of excellence in dairy farming.
              </p>
              <div className="flex items-center space-x-3">
                <Mail className="w-4 h-4" />
                <span className="text-white hover:text-gray-300 transition-colors">info@milkco.com</span>
              </div>
            </div>

            {/* Company */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Company</h3>
              <ul className="space-y-2">
                <li><a href="#" className="text-white hover:text-gray-300 transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="text-white hover:text-gray-300 transition-colors">Terms and Conditions</a></li>
                <li><a href="#" className="text-white hover:text-gray-300 transition-colors">Shipping & Return Policy</a></li>
              </ul>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
              <ul className="space-y-2">
                <li><a href="#home" className="text-white hover:text-gray-300 transition-colors">Home</a></li>
                <li><a href="#" className="text-white hover:text-gray-300 transition-colors">Shop</a></li>
                <li><a href="#about" className="text-white hover:text-gray-300 transition-colors">About</a></li>
                <li><a href="#contact" className="text-white hover:text-gray-300 transition-colors">Contact Us</a></li>
              </ul>
            </div>

            {/* Contact Us */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Contact Us</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <Phone className="w-4 h-4 flex-shrink-0" />
                  <span className="text-white hover:text-gray-300 transition-colors">081 235 4456</span>
                </div>
                <div className="flex items-start space-x-3">
                  <MapPin className="w-4 h-4 flex-shrink-0 mt-1" />
                  <div className="text-white hover:text-gray-300 transition-colors">
                    <div>43, Kandy Road,Malabe</div>
                    <div>Sri Lanka</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-blue-700 mt-8 pt-8 text-center">
            <p className="text-white">
              © 2025 MilkCo. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;