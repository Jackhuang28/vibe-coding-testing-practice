import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DashboardPage } from '../DashboardPage';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { MemoryRouter } from 'react-router-dom';
import { server } from '../../mocks/server';
import { http, HttpResponse } from 'msw';

// Mock useAuth 勾子，以便根據測試案例切換用戶身份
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
    };
});

const renderDashboardPage = () => {
    return render(
        <MemoryRouter>
            <DashboardPage />
        </MemoryRouter>
    );
};

describe('DashboardPage 測試', () => {

    beforeEach(() => {
        vi.clearAllMocks();
        // 預設模擬一般用戶
        (useAuth as any).mockReturnValue({
            user: { username: 'TestUser', role: 'user' },
            logout: mockLogout,
        });
    });

    describe('前端元素', () => {
        it('渲染儀表板標題與基本資訊', async () => {
            renderDashboardPage();

            expect(screen.getByText('儀表板')).toBeInTheDocument();
            expect(screen.getByText('Welcome, TestUser 👋')).toBeInTheDocument();
            expect(screen.getByText('一般用戶')).toBeInTheDocument();
        });

        it('載入中狀態顯示', () => {
            // 模擬 API 延遲
            server.use(
                http.get('*/api/products', async () => {
                    return new Promise((resolve) => setTimeout(() => resolve(HttpResponse.json([])), 100));
                })
            );

            renderDashboardPage();
            expect(screen.getByText('載入商品中...')).toBeInTheDocument();
            expect(screen.getByText('商品列表')).toBeInTheDocument();
        });
    });

    describe('驗證權限', () => {
        it('管理員視圖 - 應顯示管理後台連結', () => {
            (useAuth as any).mockReturnValue({
                user: { username: 'AdminUser', role: 'admin' },
                logout: mockLogout,
            });

            renderDashboardPage();
            expect(screen.getByText('🛠️ 管理後台')).toBeInTheDocument();
            expect(screen.getByText('管理員')).toBeInTheDocument();
        });

        it('一般用戶視圖 - 不應顯示管理後台連結', () => {
            (useAuth as any).mockReturnValue({
                user: { username: 'TestUser', role: 'user' },
                logout: mockLogout,
            });

            renderDashboardPage();
            expect(screen.queryByText('🛠️ 管理後台')).not.toBeInTheDocument();
            expect(screen.getByText('一般用戶')).toBeInTheDocument();
        });
    });

    describe('Mock API', () => {
        it('商品列表渲染成功', async () => {
            const mockProducts = [
                { id: 1, name: '商品 A', description: '描述 A', price: 1000 },
                { id: 2, name: '商品 B', description: '描述 B', price: 2500 }
            ];

            server.use(
                http.get('/api/products', () => {
                    return HttpResponse.json({ products: mockProducts });
                })
            );

            renderDashboardPage();

            expect(await screen.findByText('商品 A')).toBeInTheDocument();
            expect(screen.getByText('描述 A')).toBeInTheDocument();
            expect(screen.getByText('NT$ 1,000')).toBeInTheDocument();

            expect(screen.getByText('商品 B')).toBeInTheDocument();
            expect(screen.getByText('描述 B')).toBeInTheDocument();
            expect(screen.getByText('NT$ 2,500')).toBeInTheDocument();
        });

        it('商品載入失敗 - 顯示錯誤訊息', async () => {
            server.use(
                http.get('*/api/products', () => {
                    return HttpResponse.json({ message: 'Server Internal Error' }, { status: 500 });
                })
            );

            renderDashboardPage();

            expect(await screen.findByText('Server Internal Error')).toBeInTheDocument();
            expect(screen.getByText('⚠️')).toBeInTheDocument();
        });
    });

    describe('function 邏輯', () => {
        it('執行登出功能', async () => {
            renderDashboardPage();

            const logoutButton = screen.getByRole('button', { name: '登出' });
            fireEvent.click(logoutButton);

            expect(mockLogout).toHaveBeenCalledTimes(1);
            expect(mockNavigate).toHaveBeenCalledWith('/login', expect.objectContaining({ replace: true }));
        });
    });
});
