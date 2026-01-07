import React from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ContactPage from '../components/ContactPage';
{/* app.jsx === <Route path="/contact" element={<Contact />} /> */}
const Contact = () => {
  return (
    <div>
        <Navbar />
        <ContactPage />
        <Footer /> 
    </div>
  );
};

export default Contact;