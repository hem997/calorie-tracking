import React from 'react'
import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { Home, Plus, Sparkles, MessageCircle, Smile, User } from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/log', icon: Plus, label: 'Log' },
  { to: '/insights', icon: Sparkles, label: 'Insights' },
  { to: '/chat', icon: MessageCircle, label: 'Chat' },
  { to: '/mood', icon: Smile, label: 'Mood' },
  { to: '/profile', icon: User, label: 'Profile' },
]

export default function Layout() {
  return (
    <div className="flex flex-col min-h-dvh max-w-md mx-auto bg-surface-50">
      {/* Main content */}
      <main className="flex-1 overflow-y-auto pb-24">
        <Outlet />
      </main>

      {/* Bottom navigation — Bright OS style */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-zinc-100 safe-bottom z-50">
        <div className="flex items-center justify-around px-2 pt-2 pb-2">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                clsx(
                  'nav-item',
                  isActive
                    ? 'text-primary-500 bg-primary-50'
                    : 'text-zinc-400 hover:text-zinc-600'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={22}
                    strokeWidth={isActive ? 2.5 : 1.8}
                    className={clsx(
                      'transition-transform duration-150',
                      isActive && 'scale-110'
                    )}
                  />
                  <span className="text-[10px] font-semibold tracking-tight">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
