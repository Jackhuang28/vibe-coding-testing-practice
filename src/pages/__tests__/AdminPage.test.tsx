import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminPage } from '../AdminPage';
import { useAuth } from '../../context/AuthContext';
import { MemoryRouter } from 'react-router-dom';

// Mock useAuth
vi.mock('../../context/AuthContext', async (importOriginal) => {
    const original = await importOriginal<typeof import('../../context/AuthContext')>();
    return {
        ...original,
        useAuth: vi.fn(),
    };
});

const mockLogout = vi.fn();
const mockNavigate = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
    const original = await importOriginal<typeof import('react-router-dom')>();
    return {
        ...original,
        useNavigate: () => mockNavigate,
        Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
            <a href={to}>{children}</a>
        ),
    };
});

const renderAdminPage = () => {
    return render(
        <MemoryRouter>
            <AdminPage />
        </MemoryRouter>
    );
};

describe('AdminPage 測試', () => {

    beforeEach(() => {
        vi.clearAllMocks();
        // 預設模擬管理員
        (useAuth as any).mockReturnValue({
            user: { username: 'AdminUser', role: 'admin' },
            logout: mockLogout,
        });
    });

    describe('前端元素', () => {
        it('渲染管理後台標題與專屬內容', () => {
            renderAdminPage();
            expect(screen.getByText('🛠️ 管理後台')).toBeInTheDocument();
            expect(screen.getByText('管理員專屬頁面')).toBeInTheDocument();
            expect(screen.getByText('只有 admin 角色可以訪問')).toBeInTheDocument();
        });

        it('顯示角色標籤', () => {
            renderAdminPage();
            const badge = screen.getByText('管理員');
            expect(badge).toBeInTheDocument();
            expect(badge).toHaveClass('admin');
        });
    });

    describe('function 邏輯', () => {
        it('返回儀表板連結', () => {
            renderAdminPage();
            const backLink = screen.getByText('← 返回');
            expect(backLink).toBeInTheDocument();
            expect(backLink.getAttribute('href')).toBe('/dashboard');
        });

        it('執行登出功能', () => {
            renderAdminPage();
            const logoutButton = screen.getByRole('button', { name: '登出' });
            fireEvent.click(logoutButton);

            expect(mockLogout).toHaveBeenCalledTimes(1);
            expect(mockNavigate).toHaveBeenCalledWith('/login', expect.objectContaining({ replace: true }));
        });
    });
});
