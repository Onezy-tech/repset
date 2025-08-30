import React from 'react';
import { render, screen } from '@testing-library/react';
import { TypingIndicator } from '../TypingIndicator';

describe('TypingIndicator', () => {
  it('renders nothing when no users are typing', () => {
    const { container } = render(<TypingIndicator users={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders single user typing correctly', () => {
    render(<TypingIndicator users={['John']} />);
    
    expect(screen.getByText('John is typing...')).toBeInTheDocument();
  });

  it('renders two users typing correctly', () => {
    render(<TypingIndicator users={['John', 'Jane']} />);
    
    expect(screen.getByText('John and Jane are typing...')).toBeInTheDocument();
  });

  it('renders three users typing correctly', () => {
    render(<TypingIndicator users={['John', 'Jane', 'Bob']} />);
    
    expect(screen.getByText('John, Jane and Bob are typing...')).toBeInTheDocument();
  });

  it('renders multiple users with overflow correctly', () => {
    render(<TypingIndicator users={['John', 'Jane', 'Bob', 'Alice']} />);
    
    expect(screen.getByText('John, Jane, Bob and 1 other are typing...')).toBeInTheDocument();
  });

  it('renders multiple users with multiple overflow correctly', () => {
    render(<TypingIndicator users={['John', 'Jane', 'Bob', 'Alice', 'Charlie']} />);
    
    expect(screen.getByText('John, Jane, Bob and 2 others are typing...')).toBeInTheDocument();
  });

  it('respects maxDisplayUsers prop', () => {
    render(
      <TypingIndicator 
        users={['John', 'Jane', 'Bob', 'Alice']} 
        maxDisplayUsers={2}
      />
    );
    
    expect(screen.getByText('John, Jane and 2 others are typing...')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <TypingIndicator 
        users={['John']} 
        className="custom-class" 
      />
    );
    
    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('shows animated dots', () => {
    render(<TypingIndicator users={['John']} />);
    
    const badge = screen.getByText('John is typing...').closest('div');
    const dots = badge?.querySelectorAll('.animate-bounce');
    
    expect(dots).toHaveLength(3);
  });

  it('has pulse animation on the badge', () => {
    render(<TypingIndicator users={['John']} />);
    
    const badge = screen.getByText('John is typing...').closest('div');
    expect(badge).toHaveClass('animate-pulse');
  });

  describe('Edge cases', () => {
    it('handles empty user names gracefully', () => {
      render(<TypingIndicator users={['', 'John']} />);
      
      expect(screen.getByText(' and John are typing...')).toBeInTheDocument();
    });

    it('handles single character user names', () => {
      render(<TypingIndicator users={['A', 'B']} />);
      
      expect(screen.getByText('A and B are typing...')).toBeInTheDocument();
    });

    it('handles very long user names', () => {
      const longName = 'VeryLongUserNameThatMightCauseIssues';
      render(<TypingIndicator users={[longName]} />);
      
      expect(screen.getByText(`${longName} is typing...`)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('provides appropriate text content for screen readers', () => {
      render(<TypingIndicator users={['John', 'Jane']} />);
      
      const text = screen.getByText('John and Jane are typing...');
      expect(text).toBeInTheDocument();
      expect(text.tagName.toLowerCase()).toBe('span');
    });

    it('maintains semantic structure', () => {
      render(<TypingIndicator users={['John']} />);
      
      // Should be wrapped in a badge component
      const badge = screen.getByText('John is typing...').closest('div');
      expect(badge).toHaveClass('inline-flex'); // Badge component class
    });
  });

  describe('Animation timing', () => {
    it('applies different animation delays to dots', () => {
      render(<TypingIndicator users={['John']} />);
      
      const badge = screen.getByText('John is typing...').closest('div');
      const dots = badge?.querySelectorAll('.animate-bounce');
      
      expect(dots?.[0]).toHaveStyle('animation-delay: 0ms');
      expect(dots?.[1]).toHaveStyle('animation-delay: 150ms');
      expect(dots?.[2]).toHaveStyle('animation-delay: 300ms');
    });
  });
});