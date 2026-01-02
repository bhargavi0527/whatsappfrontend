import * as React from "react"
import { cn } from "@/lib/utils"

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg" | "xl"
  className?: string
  text?: string
  fullScreen?: boolean
}

const sizeClasses = {
  sm: "w-4 h-4 border-2",
  md: "w-8 h-8 border-2",
  lg: "w-12 h-12 border-3",
  xl: "w-16 h-16 border-4",
}

const textSizeClasses = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
  xl: "text-lg",
}

export function LoadingSpinner({
  size = "md",
  className,
  text,
  fullScreen = false,
}: LoadingSpinnerProps) {
  const spinner = (
    <div className={cn("flex flex-col items-center justify-center gap-3", className)}>
      <div
        className={cn(
          "animate-spin rounded-full border-[#00b2b8] border-t-transparent",
          sizeClasses[size]
        )}
      />
      {text && (
        <p className={cn("text-gray-600 font-medium", textSizeClasses[size])}>
          {text}
        </p>
      )}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
        {spinner}
      </div>
    )
  }

  return spinner
}

// Page loading overlay component
interface PageLoadingProps {
  isLoading: boolean
  text?: string
}

export function PageLoading({ isLoading, text = "Loading..." }: PageLoadingProps) {
  if (!isLoading) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          {/* Outer ring */}
          <div className="w-16 h-16 rounded-full border-4 border-[#e0f7fa]" />
          {/* Spinning ring */}
          <div className="absolute inset-0 w-16 h-16 rounded-full border-4 border-transparent border-t-[#00b2b8] animate-spin" />
          {/* Inner dot */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-3 h-3 rounded-full bg-[#00b2b8] animate-pulse" />
          </div>
        </div>
        <p className="text-[#00b2b8] font-semibold text-lg">{text}</p>
      </div>
    </div>
  )
}

// Button loading state
interface ButtonLoadingProps {
  isLoading: boolean
  children: React.ReactNode
  loadingText?: string
}

export function ButtonLoading({ isLoading, children, loadingText }: ButtonLoadingProps) {
  if (!isLoading) return <>{children}</>

  return (
    <span className="flex items-center gap-2">
      <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
      {loadingText || "Loading..."}
    </span>
  )
}

// Inline loading for tables/lists
interface InlineLoadingProps {
  text?: string
  className?: string
}

export function InlineLoading({ text = "Loading...", className }: InlineLoadingProps) {
  return (
    <div className={cn("flex items-center justify-center gap-2 py-8 text-gray-500", className)}>
      <div className="w-5 h-5 rounded-full border-2 border-[#00b2b8] border-t-transparent animate-spin" />
      <span>{text}</span>
    </div>
  )
}
