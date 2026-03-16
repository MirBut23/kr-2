import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ProductsPage = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState({
        title: '',
        category: '',
        description: '',
        price: ''
    });
    
    const { user, logout } = useAuth();

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const response = await api.get('/products');
            setProducts(response.data);
        } catch (err) {
            setError('Ошибка загрузки товаров');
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingProduct) {
                const response = await api.put(`/products/${editingProduct.id}`, formData);
                setProducts(products.map(p => p.id === editingProduct.id ? response.data : p));
            } else {
                const response = await api.post('/products', formData);
                setProducts([...products, response.data]);
            }
            resetForm();
        } catch (err) {
            setError('Ошибка сохранения товара');
        }
    };

    const handleEdit = (product) => {
        setEditingProduct(product);
        setFormData({
            title: product.title,
            category: product.category,
            description: product.description,
            price: product.price
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Удалить товар?')) {
            try {
                await api.delete(`/products/${id}`);
                setProducts(products.filter(p => p.id !== id));
            } catch (err) {
                setError('Ошибка удаления товара');
            }
        }
    };

    const resetForm = () => {
        setFormData({
            title: '',
            category: '',
            description: '',
            price: ''
        });
        setEditingProduct(null);
        setShowForm(false);
    };

    if (loading) return <div style={styles.loading}>Загрузка...</div>;

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h1>Товары</h1>
                <div>
                    <span style={styles.userInfo}>
                        {user?.first_name} {user?.last_name}
                    </span>
                    <button onClick={() => setShowForm(!showForm)} style={styles.addButton}>
                        {showForm ? 'Отмена' : '+ Добавить товар'}
                    </button>
                    <button onClick={logout} style={styles.logoutButton}>
                        Выйти
                    </button>
                </div>
            </div>

            {error && <div style={styles.error}>{error}</div>}

            {showForm && (
                <div style={styles.formContainer}>
                    <h3>{editingProduct ? 'Редактировать' : 'Новый товар'}</h3>
                    <form onSubmit={handleSubmit}>
                        <input
                            name="title"
                            placeholder="Название"
                            value={formData.title}
                            onChange={handleInputChange}
                            required
                            style={styles.input}
                        />
                        <input
                            name="category"
                            placeholder="Категория"
                            value={formData.category}
                            onChange={handleInputChange}
                            required
                            style={styles.input}
                        />
                        <textarea
                            name="description"
                            placeholder="Описание"
                            value={formData.description}
                            onChange={handleInputChange}
                            required
                            style={styles.textarea}
                        />
                        <input
                            name="price"
                            type="number"
                            placeholder="Цена"
                            value={formData.price}
                            onChange={handleInputChange}
                            required
                            style={styles.input}
                        />
                        <div style={styles.formButtons}>
                            <button type="submit" style={styles.saveButton}>
                                Сохранить
                            </button>
                            <button type="button" onClick={resetForm} style={styles.cancelButton}>
                                Отмена
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div style={styles.productsGrid}>
                {products.map(product => (
                    <div key={product.id} style={styles.productCard}>
                        <h3>{product.title}</h3>
                        <p style={styles.category}>{product.category}</p>
                        <p style={styles.description}>{product.description}</p>
                        <p style={styles.price}>{product.price} ₽</p>
                        <div style={styles.cardButtons}>
                            <button onClick={() => handleEdit(product)} style={styles.editButton}>
                                ✏️
                            </button>
                            <button onClick={() => handleDelete(product.id)} style={styles.deleteButton}>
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
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px'
    },
    userInfo: {
        marginRight: '15px',
        fontWeight: 'bold'
    },
    addButton: {
        padding: '8px 16px',
        backgroundColor: '#4CAF50',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        marginRight: '10px'
    },
    logoutButton: {
        padding: '8px 16px',
        backgroundColor: '#f44336',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer'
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
    textarea: {
        width: '100%',
        padding: '10px',
        marginBottom: '10px',
        borderRadius: '4px',
        border: '1px solid #ddd',
        minHeight: '80px'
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
    productsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: '20px'
    },
    productCard: {
        backgroundColor: 'white',
        padding: '15px',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        position: 'relative'
    },
    category: {
        color: '#666',
        fontSize: '14px',
        margin: '5px 0'
    },
    description: {
        color: '#333',
        margin: '10px 0'
    },
    price: {
        fontSize: '18px',
        fontWeight: 'bold',
        color: '#4CAF50'
    },
    cardButtons: {
        position: 'absolute',
        top: '10px',
        right: '10px'
    },
    editButton: {
        padding: '5px 10px',
        marginRight: '5px',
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

export default ProductsPage;