import React, { useState } from 'react';
import { loginStyles } from '../assets/dummyStyles';
import { toast, ToastContainer } from 'react-toastify';
import axios from 'axios';

import { ArrowLeft, Clapperboard, EyeOff, Eye, Film, Popcorn } from 'lucide-react';

const API_BASE = 'http://localhost:5000/api/auth';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  //handlesubmit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    if (!formData.password || formData.password.length < 6) {
      toast.error('Password must be at least 6 characters long');
      setIsLoading(false);
      return;
    }

    try {
      const payload = {
        email: formData.email.trim(),
        password: formData.password,
      };

      const res = await axios.post(`${API_BASE}/login`, payload, {
        headers: { 'Content-Type': 'application/json' },
      });

      const data = res.data;

      if (data?.success) {
        toast.success(data.message || 'Login successful');

        localStorage.setItem(
          'cine_auth',
          JSON.stringify({
            isLoggedIn: true,
            email: data?.user?.email || formData.email,
          })
        );

        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem(
          'userEmail',
          data?.user?.email || formData.email
        );

        if (data.token) {
          localStorage.setItem('token', data.token);
        }

        setTimeout(() => {
          window.location.href = '/';
        }, 1000);
      } else {
        toast.error(data?.message || 'Login failed');
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
        err?.message ||
        'Server error'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const goBack = () => {
    window.location.href = "/";
  };

  return (
    <div className={loginStyles.pageContainer}>
      <ToastContainer
        position="top-right"
        autoClose={2000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="dark"
      />
      <div className="relative w-full max-w-md z-10">
        <div className={loginStyles.backButtonContainer}>
          <button onClick={goBack} className={loginStyles.backButton}>
            <ArrowLeft size={20} className={loginStyles.backButtonIcon} />
            <span className={loginStyles.backButtonText}>Back to Home</span>
          </button>
        </div>
        <div className={loginStyles.cardContainer}>
          <div className={loginStyles.cardHeader}>
          </div>
          <div className={loginStyles.cardContent}>
            <div className={loginStyles.headerContainer}>
              <div className="flex items-center justify-center gap-3 mb-2">
                <Film
                  size={28}
                  className="text-red-500 translate-y-[1px]"
                />
                <h2 className={loginStyles.headerTitle}>
                  CINEMA ACCESS
                </h2>
              </div>

              <p className={loginStyles.headerSubtitle}>
                Enter your credentials to continue the experience
              </p>
            </div>
            <form onSubmit={handleSubmit}>
              <div className={loginStyles.inputGroup}>
                <label htmlFor="email" className={loginStyles.label}>
                  EMAIL ADDRESS
                </label>
                <div className={loginStyles.inputContainer}>
                  <input type="email" id="email" name="email" required value={formData.email} onChange={handleChange} className={loginStyles.input}
                    placeholder="Your Email Address" />
                  <div className={loginStyles.inputIcon}>
                    <Clapperboard size={16} className="text-red-500" />
                  </div>
                </div>
              </div>

              <div className={loginStyles.inputGroup}>
                <label htmlFor="password" className={loginStyles.label}>
                  PASSWORD
                </label>
                <div className={loginStyles.inputContainer}>
                  <input type={showPassword ? 'text' : 'password'}
                    id="password" name="password" required value={formData.password}
                    onChange={handleChange}
                    className={loginStyles.inputWithIcon}
                    placeholder="Enter Your Password" />
                  <button type='button'
                    className={loginStyles.passwordToggle}
                    onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? (
                      <EyeOff size={18} className={loginStyles.passwordToggleIcon} />
                    ) : (
                      <Eye size={18} className={loginStyles.passwordToggleIcon} />
                    )}
                  </button>
                </div>
              </div>
              <button type="submit"
                disabled={isLoading}
                className={`${loginStyles.submitButton} ${isLoading ? loginStyles.submitButtonDisabled : ""
                  }`}>
                {isLoading ? (
                  <div className={loginStyles.buttonContent}>
                    <div className={loginStyles.loadingSpinner}></div>
                    <span className={loginStyles.buttonText}>SIGNING IN...</span>
                  </div>
                ) : (
                  <div className={loginStyles.buttonContent}>
                    <Popcorn size={18} className={loginStyles.buttonIcon} />
                    <span className={loginStyles.buttonText}>ACCESS YOUR ACCOUNT</span>
                  </div>
                )}
              </button>
            </form>
          </div>
        </div>
        <div className={loginStyles.footerContainer}>
          <p className={loginStyles.footerText}>
            Don't have an accout?{" "}
            <a href="/signup" className={loginStyles.footerLink}>
              Create one now
            </a>
          </p>
        </div>
      </div>
      {/*<style>{loginStyles.customCSS}</style>*/}
    </div>
  );
};

export default LoginPage;