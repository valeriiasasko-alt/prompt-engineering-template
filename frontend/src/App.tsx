import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom'
import { BookOpen, ChefHat, Sparkles } from 'lucide-react'
import { RecipeGeneratorPage } from '@/features/recipe-generation/RecipeGeneratorPage'
import { CookbookPage } from '@/features/saved-recipes/CookbookPage'

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen">
        <header className="site-header">
          <div className="site-header-inner">
            <Link to="/" className="brand-lockup" aria-label="SmartChef, на головну">
              <span className="brand-symbol">
                <ChefHat size={21} strokeWidth={2.2} />
              </span>
              <span>SmartChef</span>
            </Link>
            <nav className="site-nav" aria-label="Основна навігація">
              <NavLink to="/" end className="site-nav-link">
                <Sparkles size={17} />
                <span>Генератор</span>
              </NavLink>
              <NavLink to="/saved-recipes" className="site-nav-link">
                <BookOpen size={17} />
                <span>Кулінарна книга</span>
              </NavLink>
            </nav>
          </div>
        </header>
        <Routes>
          <Route path="/" element={<RecipeGeneratorPage />} />
          <Route path="/saved-recipes" element={<CookbookPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App
