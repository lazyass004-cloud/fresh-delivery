import restaurantModel from "../models/restaurantModel.js";

export async function canManageRestaurant(user, restaurantId) {
  if (user.role === "admin") {
    return true;
  } else if (user.role !== "restaurant_owner") {
    return false;
  } else {
    const restaurant = await restaurantModel.getRestaurantById(restaurantId);
    if (!restaurant) {
      return false;
    }
    if (restaurant.owner_id === user.userId) {
      return true;
    } else {
      return false;
    }
  }
}
