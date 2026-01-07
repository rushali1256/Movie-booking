import React from 'react';
import SeatSelectorPages from './components/SeatSelectorPages';
{/* app.jsx === <Route path="/movies/:id/seat/:slot" element={<SeatSelector />} /> */}
{/* app.jsx === <Route path="/movies/:id/seat-selector/:slot" element={<SeatSelector />} /> */}
//pages
const SeatSelector = () => {
  return (
    <div>
      <SeatSelectorPages/>
    </div>
  )
}

export default SeatSelector;