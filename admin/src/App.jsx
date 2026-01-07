import React from "react";
import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import ListMovies from "./Pages/ListMovies";
import Dashboard from "./Pages/Dashboard";
import BookingsPage from "./Pages/BookingsPage";

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/listmovies" element={<ListMovies/>} />
      <Route path="/dashboard" element={<Dashboard/>} />
      <Route path="/bookings" element={<BookingsPage/>} />
    </Routes>
  );
};

export default App; 
