import { fireEvent, render, screen } from '@testing-library/react';
import { Pagination } from '../pagination';

describe('Pagination Component', () => {
    const defaultProps = {
        currentPage: 1,
        totalPages: 10,
        totalItems: 80,
        itemsPerPage: 8,
        onPageChange: jest.fn(),
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders pagination controls correctly', () => {
        render(<Pagination {...defaultProps} />);

        // Check if page info is displayed
        expect(screen.getByText('Page 1 of 10')).toBeInTheDocument();
        expect(screen.getByText('1-8 of 80 items')).toBeInTheDocument();

        // Check if navigation buttons are present
        expect(screen.getByLabelText('Go to previous page')).toBeInTheDocument();
        expect(screen.getByLabelText('Go to next page')).toBeInTheDocument();
    });

    it('disables previous button on first page', () => {
        render(<Pagination {...defaultProps} currentPage={1} />);

        const prevButton = screen.getByLabelText('Go to previous page');
        expect(prevButton).toBeDisabled();
    });

    it('disables next button on last page', () => {
        render(<Pagination {...defaultProps} currentPage={10} totalPages={10} />);

        const nextButton = screen.getByLabelText('Go to next page');
        expect(nextButton).toBeDisabled();
    });

    it('calls onPageChange when page number is clicked', () => {
        const onPageChange = jest.fn();
        render(<Pagination {...defaultProps} onPageChange={onPageChange} />);

        const pageButton = screen.getByLabelText('Go to page 2');
        fireEvent.click(pageButton);

        expect(onPageChange).toHaveBeenCalledWith(2);
    });

    it('calls onPreviousPage when previous button is clicked', () => {
        const onPreviousPage = jest.fn();
        render(<Pagination {...defaultProps} currentPage={2} onPreviousPage={onPreviousPage} />);

        const prevButton = screen.getByLabelText('Go to previous page');
        fireEvent.click(prevButton);

        expect(onPreviousPage).toHaveBeenCalled();
    });

    it('calls onNextPage when next button is clicked', () => {
        const onNextPage = jest.fn();
        render(<Pagination {...defaultProps} onNextPage={onNextPage} />);

        const nextButton = screen.getByLabelText('Go to next page');
        fireEvent.click(nextButton);

        expect(onNextPage).toHaveBeenCalled();
    });

    it('supports keyboard navigation', () => {
        const onPageChange = jest.fn();
        render(<Pagination {...defaultProps} currentPage={5} onPageChange={onPageChange} />);

        const nav = screen.getByRole('navigation');

        // Test arrow key navigation
        fireEvent.keyDown(nav, { key: 'ArrowRight' });
        expect(onPageChange).toHaveBeenCalledWith(6);

        fireEvent.keyDown(nav, { key: 'ArrowLeft' });
        expect(onPageChange).toHaveBeenCalledWith(4);

        // Test Home/End keys
        fireEvent.keyDown(nav, { key: 'Home' });
        expect(onPageChange).toHaveBeenCalledWith(1);

        fireEvent.keyDown(nav, { key: 'End' });
        expect(onPageChange).toHaveBeenCalledWith(10);
    });

    it('shows ellipsis for large page counts', () => {
        render(<Pagination {...defaultProps} currentPage={5} totalPages={20} />);

        // Should show ellipsis when there are many pages
        expect(screen.getAllByText('More pages')).toHaveLength(2);
    });

    it('has proper accessibility attributes', () => {
        render(<Pagination {...defaultProps} currentPage={3} />);

        const nav = screen.getByRole('navigation');
        expect(nav).toHaveAttribute('aria-label', 'Pagination Navigation');

        const currentPageButton = screen.getByLabelText('Go to page 3');
        expect(currentPageButton).toHaveAttribute('aria-current', 'page');

        // Check for screen reader announcements
        expect(screen.getByText('Page 3 of 10, showing 17 to 24 of 80 items')).toBeInTheDocument();
    });

    it('does not render when totalPages is 1 or less', () => {
        const { container } = render(<Pagination {...defaultProps} totalPages={1} />);
        expect(container.firstChild).toBeNull();
    });

    it('handles disabled state correctly', () => {
        render(<Pagination {...defaultProps} disabled={true} />);

        const prevButton = screen.getByLabelText('Go to previous page');
        const nextButton = screen.getByLabelText('Go to next page');
        const pageButton = screen.getByLabelText('Go to page 2');

        expect(prevButton).toBeDisabled();
        expect(nextButton).toBeDisabled();
        expect(pageButton).toBeDisabled();
    });
});