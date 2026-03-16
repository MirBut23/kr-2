import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const UsersPage = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [editingUser, setEditingUser] = useState(null);
    const [formData, setFormData] = useState({
        email: '',
        first_name: '',
        last_name: '',
        role: 'user'
    });
    
    const { user, hasRole } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!hasRole(['admin'])) {
            navigate('/products');
            return;
        }
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const response = await api.get('/users');
            setUsers(response.data);
        } catch (err) {
            setError('Ошибка загрузки пользователей');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleEdit = (user) => {
        setEditingUser(user);
        setFormData({
            email: user.email,
            first_name: user.first_name,
            last_name: user.last_name,
            role: user.role
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await api.put(`/users/${editingUser.id}`, formData);
            setUsers(users.map(u => u.id === editingUser.id ? response.data : u));
            setEditingUser(null);
            resetForm();
        } catch (err) {
            setError('Ошибка обновления пользователя');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Заблокировать пользователя?')) {
            try {
                await api.delete(`/users/${id}`);
                setUsers(users.filter(u => u.id !== id));
            } catch (err) {
                setError('Ошибка удаления пользователя');
            }
        }
    };

    const resetForm = () => {
        setFormData({
            email: '',
            first_name: '',
            last_name: '',
            role: 'user'
        });
    };

    const cancelEdit = () => {
        setEditingUser(null);
        resetForm();
    };

    if (loading) return <div style={styles.loading}>Загрузка...</div>;

    return (
        <div style={styles.container}>
            <h1 style={styles.title}>Управление пользователями</h1>

            {error && <div style={styles.error}>{error}</div>}

            {editingUser && (
                <div style={styles.formContainer}>
                    <h3>Редактировать пользователя</h3>
                    <form onSubmit={handleSubmit}>
                        <input
                            name="email"
                            placeholder="Email"
                            value={formData.email}
                            onChange={handleInputChange}
                            required
                            style={styles.input}
                        />
                        <input
                            name="first_name"
                            placeholder="Имя"
                            value={formData.first_name}
                            onChange={handleInputChange}
                            required
                            style={styles.input}
                        />
                        <input
                            name="last_name"
                            placeholder="Фамилия"
                            value={formData.last_name}
                            onChange={handleInputChange}
                            required
                            style={styles.input}
                        />
                        <select
                            name="role"
                            value={formData.role}
                            onChange={handleInputChange}
                            style={styles.select}
                        >
                            <option value="user">Пользователь</option>
                            <option value="seller">Продавец</option>
                            <option value="admin">Администратор</option>
                        </select>
                        <div style={styles.formButtons}>
                            <button type="submit" style={styles.saveButton}>
                                Сохранить
                            </button>
                            <button type="button" onClick={cancelEdit} style={styles.cancelButton}>
                                Отмена
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div style={styles.usersList}>
                {users.map(u => (
                    <div key={u.id} style={styles.userCard}>
                        <div style={styles.userInfo}>
                            <p><strong>{u.first_name} {u.last_name}</strong></p>
                            <p>Email: {u.email}</p>
                            <p>Роль: {u.role}</p>
                        </div>
                        <div style={styles.userActions}>
                            <button onClick={() => handleEdit(u)} style={styles.editButton}>
                                ✏️
                            </button>
                            <button onClick={() => handleDelete(u.id)} style={styles.deleteButton}>
                                🗑️
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const styles = {
    container: {
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '20px'
    },
    title: {
        marginBottom: '20px'
    },
    formContainer: {
        backgroundColor: 'white',
        padding: '20px',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        marginBottom: '20px'
    },
    input: {
        width: '100%',
        padding: '10px',
        marginBottom: '10px',
        borderRadius: '4px',
        border: '1px solid #ddd'
    },
    select: {
        width: '100%',
        padding: '10px',
        marginBottom: '10px',
        borderRadius: '4px',
        border: '1px solid #ddd',
        backgroundColor: 'white'
    },
    formButtons: {
        display: 'flex',
        gap: '10px'
    },
    saveButton: {
        padding: '10px 20px',
        backgroundColor: '#4CAF50',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer'
    },
    cancelButton: {
        padding: '10px 20px',
        backgroundColor: '#9e9e9e',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer'
    },
    usersList: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: '20px'
    },
    userCard: {
        backgroundColor: 'white',
        padding: '15px',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    userInfo: {
        flex: 1
    },
    userActions: {
        display: 'flex',
        gap: '5px'
    },
    editButton: {
        padding: '5px 10px',
        backgroundColor: '#2196F3',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer'
    },
    deleteButton: {
        padding: '5px 10px',
        backgroundColor: '#f44336',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer'
    },
    error: {
        backgroundColor: '#ffebee',
        color: '#c62828',
        padding: '10px',
        borderRadius: '4px',
        marginBottom: '15px'
    },
    loading: {
        textAlign: 'center',
        padding: '50px',
        fontSize: '18px'
    }
};

export default UsersPage;