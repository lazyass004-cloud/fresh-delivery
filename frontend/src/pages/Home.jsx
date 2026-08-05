import {useEffect, useState} from 'react';
import api from '../api/api';
import RestaurantCard from '../components/RestaurantCard';

function Home(){
    const [restaurants, setRestaurants] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchRestaurants = async () =>{
            try{
                const res = await api.get('/restaurants');
                setRestaurants(res.data.data);
            }catch(err){
                console.error('Ошибка загрузки ресторанов', err);
            }finally{
                setLoading(false);
            }
        };
        fetchRestaurants();
    }, []);

    if(loading) return <div>Загрузка...</div>;

    return(
        <div className='container'>
            <h1>Рестораны</h1>
            <div className='restaurants-grid'>
                {restaurants.map(restaurant => (
                    <RestaurantCard key={restaurant.id} restaurant={restaurant}/>
                ))}
            </div>
        </div>
    );
}

export default Home;