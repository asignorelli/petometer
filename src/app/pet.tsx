import AppButton from "@/components/AppButton";
import CoinDisplay from "@/components/CoinDisplay";
import InventoryItemCard from "@/components/InventoryItemCard";
import { sharedStyles } from "@/constants/sharedStyles";
import { useGame } from "@/context/context";
import { getThemeColors } from "@/utils/getThemeColors";
import { useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
//  
//--------------  PET SCREEN ------------------------
//
export default function PetScreen() {

  //VARIABLES ---------------------------

  //step logic
  const [petHealth, setPetHealth] = useState<number>(100);
  const [petHappiness, setPetHappiness] = useState<number>(100);
  const { foodInventory, coinBal, resetInventory, eatFood, addFood, clothing, buyClothing,
    equipClothing, furnitureOwned, buyFurniture, placeFurniture, rooms,
    equipRoom } = useGame();
  const themeColors = getThemeColors(rooms);

  //handle eating "animation" lol
  const [isEating, setIsEating] = useState(false);
  const eatingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  //for display buttons opening a new tab for feeding/equipping
  const [openPanel, setOpenPanel] = useState<"food" | "clothing" | "furniture" | "room" | null>(null);


  //death logic
  const [isDead, setIsDead] = useState(false);

  //fix layout for all screens
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  // //for testing purposes only
  // useEffect(() => {
  //   addFood("apple", "Apple", 10);
  //   addFood("salad", "Salad", 25);
  //   addFood("banana", "Banana", 15);
  //   buyClothing("cool_hat", "Cool Hat", 10);
  //   buyFurniture("blue_chair", "Blue Chair", "chair", 5);
  //   buyFurniture("red_chair", "Red Chair", "chair", 8);
  //   buyFurniture("blue_wall", "Blue Wall", "wall", 6);
  //   buyFurniture("green_wall", "Green Wall", "wall", 7);  // second wall, for testing
  //   buyFurniture("pink_wall", "Pink Wall", "wall", 9);    // third wall, for testing
  // }, []);



  //PET ACTIONS ---------------------------

  //feeding actions
  const bowIdleImages: Record<string, any> = {
    ribbon_blue: require('@/assets/images/cat/bluebow_idle.png'),
    ribbon_brown: require('@/assets/images/cat/brownbow_idle.png'),
    ribbon_green: require('@/assets/images/cat/greenbow_idle.png'),
    ribbon_pink: require('@/assets/images/cat/pinkbow_idle.png'),
    ribbon_purple: require('@/assets/images/cat/purplebow_idle.png'),
    ribbon_red: require('@/assets/images/cat/redbow_idle.png'),
    ribbon_white: require('@/assets/images/cat/whitebow_idle.png'),
    ribbon_yellow: require('@/assets/images/cat/yellowbow_idle.png'),
  };

  const bowEatImages: Record<string, any> = {
    ribbon_blue: require('@/assets/images/cat/bluebow_eat.png'),
    ribbon_brown: require('@/assets/images/cat/brownbow_eat.png'),
    ribbon_green: require('@/assets/images/cat/greenbow_eat.png'),
    ribbon_pink: require('@/assets/images/cat/pinkbow_eat.png'),
    ribbon_purple: require('@/assets/images/cat/purplebow_eat.png'),
    ribbon_red: require('@/assets/images/cat/redbow_eat.png'),
    ribbon_white: require('@/assets/images/cat/whitebow_eat.png'),
    ribbon_yellow: require('@/assets/images/cat/yellowbow_eat.png'),
  };

  function getCatImage() {
    const equippedBow = clothing.find(c => c.equipped);
    const bowId = equippedBow ? equippedBow.id : null;

    if (isEating) {
      if (bowId && bowEatImages[bowId]) {
        return bowEatImages[bowId];
      }
      return require('@/assets/images/cat/eat.png');
    }

    if (bowId && bowIdleImages[bowId]) {
      return bowIdleImages[bowId];
    }
    return require('@/assets/images/cat/Idle.png');
  }

  //for furniture items
  function isPlaced(id: string): boolean {
    return furnitureOwned.some(f => f.id === id && f.placed);
  }

  //happiness functions
  function decreaseHappiness(value: number) {
    setPetHappiness(prevHappiness => Math.max(prevHappiness - value, 0));
  }
  function increaseHappiness(value: number) {
    setPetHappiness(prevHappiness => Math.min(prevHappiness + value, 100));
  }
  //calculate the mood boost gained from equipping clothing/furniture item
  //the effect is gained on equipped and lost on unequip
  function equipsMoodBoost(): number {
    let boost = 0;
    for (let i = 0; i < clothing.length; i++) {
      if (clothing[i].equipped) {
        boost += clothing[i].moodBoost;
      }
    }
    for (let i = 0; i < furnitureOwned.length; i++) {
      if (furnitureOwned[i].placed) {
        boost += furnitureOwned[i].moodBoost;
      }
    }
    return boost;
  }
  //separate the base happiness from the mood boost
  //this is cuz i want this to change dependent on equpping/unequipping items
  const displayHappiness = Math.min(petHappiness + equipsMoodBoost(), 100);

  //health functions
  function increaseHealth(value: number) {
    if (displayHappiness > 80) {
      value = value * 2;
    }
    else if (displayHappiness < 20) {
      value = Math.floor(value / 2);
    }
    setPetHealth(prevHealth => Math.min(prevHealth + value, 100));
  }
  function decreaseHealth(value: number) {
    if (displayHappiness > 80) value = Math.floor(value / 2);
    else if (displayHappiness < 20) value = value * 2;

    setPetHealth(prevHealth => {
      const newHealth = Math.max(prevHealth - value, 0);
      if (newHealth <= 0) {
        setIsDead(true);
      }
      return newHealth;
    });
  }

  //decrease health and happiness over time
  useEffect(() => {
    const intervalId = setInterval(() => {
      decreaseHealth(5);
      decreaseHappiness(1);
    }, 10000);

    return () => clearInterval(intervalId);
  }, [displayHappiness]);

  //feeding logic
  function feedPet(foodId: string) {
    const healthGain = eatFood(foodId);
    if (healthGain !== null) {
      increaseHealth(healthGain);
      increaseHappiness(healthGain);

      setIsEating(true);

      if (eatingTimeoutRef.current) {
        clearTimeout(eatingTimeoutRef.current);
      }
      eatingTimeoutRef.current = setTimeout(() => {
        setIsEating(false);
      }, 2000);
    }
  }

  //handle room changing color logic
  function getRoomImage() {
    const equippedRoom = rooms.find(r => r.equipped);
    const roomId = equippedRoom ? equippedRoom.id : "gray";

    switch (roomId) {
      case "gray":
        return require('@/assets/images/rooms/grayRoom.png');
      case "pink":
        return require('@/assets/images/rooms/pinkRoom.png');
      case "black":
        return require('@/assets/images/rooms/blackRoom.png');
      case "blue":
        return require('@/assets/images/rooms/blueRoom.png');
      case "navy":
        return require('@/assets/images/rooms/navyRoom.png');
      case "coral":
        return require('@/assets/images/rooms/coralRoom.png');
      case "jungle":
        return require('@/assets/images/rooms/jungleRoom.png');
      case "darkTan":
        return require('@/assets/images/rooms/darkTanRoom.png');
      case "purple":
        return require('@/assets/images/rooms/purpleRoom.png');
      case "tan":
        return require('@/assets/images/rooms/tanRoom.png');
      default:
        return require('@/assets/images/rooms/grayRoom.png');
    }
  }

  //used for happiness bar changing with happy boost
  function getHappyBarImage() {
    if (displayHappiness <= 0) return require('@/assets/images/icons/dead_bar.png');
    if (displayHappiness <= 20) return require('@/assets/images/icons/sad_bar.png');
    if (displayHappiness <= 50) return require('@/assets/images/icons/neutral_bar.png');
    return require('@/assets/images/icons/happy_bar.png');
  }

  //for death (feed yo kitty!)
  function restartPet() {
    resetInventory();
    setPetHealth(100);
    setPetHappiness(100);
    setIsDead(false);
  }

  const PANEL_HEIGHT = 150;


  if (isDead) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#222", padding: 24 }}>
        <Text style={{ color: "white", fontFamily: "Pixgamer", fontSize: 28, textAlign: "center", marginBottom: 16 }}>
          You haven't fed your pet and it died!
        </Text>
        <Text style={{ color: "white", fontFamily: "Pixgamer", fontSize: 18, textAlign: "center", marginBottom: 24 }}>
          Restart to get a new pet!
        </Text>
        <AppButton onPress={restartPet} label="Restart" themeColors={getThemeColors(rooms)} fullWidth />
      </View>
    );
  }
  //RENDER ---------------------------
  return (
    <View style={{ flex: 1 }}>
      <View style={{
        position: "absolute",
        width: screenWidth,
        height: screenHeight,
        bottom: openPanel ? PANEL_HEIGHT : 0,
      }}>
        <Image
          source={getRoomImage()}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
        />
        {isPlaced("catbed") && (
          <Image source={require('@/assets/images/furniture/catbed.png')} style={{ position: "absolute", width: screenWidth * 0.28, height: screenHeight * 0.15, bottom: screenHeight * 0.03, left: screenWidth * 0.05 }} resizeMode="contain" />
        )}
        {isPlaced("cathouse") && (
          <Image source={require('@/assets/images/furniture/cathouse.png')} style={{ position: "absolute", width: screenWidth * 0.38, height: screenHeight * 0.42, bottom: screenHeight * 0.07, left: screenWidth * 0.06 }} resizeMode="contain" />
        )}
        {isPlaced("cattree") && (
          <Image source={require('@/assets/images/furniture/cattree.png')} style={{ position: "absolute", width: screenWidth * 0.38, height: screenHeight * 0.35, bottom: screenHeight * 0.14, left: screenWidth * 0.6 }} resizeMode="contain" />
        )}
        {isPlaced("lamp") && (
          <Image source={require('@/assets/images/furniture/lamp.png')} style={{ position: "absolute", width: screenWidth * 0.2, height: screenHeight * 0.11, top: screenHeight * 0.04, left: screenWidth * 0.52 }} resizeMode="contain" />
        )}
        {isPlaced("mousetoy") && (
          <Image source={require('@/assets/images/furniture/mousetoy.png')} style={{ position: "absolute", width: screenWidth * 0.1, height: screenHeight * 0.06, bottom: screenHeight * 0.03, left: screenWidth * 0.3 }} resizeMode="contain" />
        )}
        {isPlaced("painting") && (
          <Image source={require('@/assets/images/furniture/painting.png')} style={{ position: "absolute", width: screenWidth * 0.18, height: screenHeight * 0.1, top: screenHeight * 0.35, left: screenWidth * 0.86 }} resizeMode="contain" />
        )}
        {isPlaced("plant") && (
          <Image source={require('@/assets/images/furniture/plant.png')} style={{ position: "absolute", width: screenWidth * 0.37, height: screenHeight * 0.2, bottom: screenHeight * 0.12, left: screenWidth * 0.75 }} resizeMode="contain" />
        )}
        {isPlaced("scratchpost") && (
          <Image source={require('@/assets/images/furniture/scratchpost.png')} style={{ position: "absolute", width: screenWidth * 0.18, height: screenHeight * 0.1, bottom: screenHeight * 0.03, left: screenWidth * 0.58 }} resizeMode="contain" />
        )}
        {isPlaced("window") && (
          <Image source={require('@/assets/images/furniture/window.png')} style={{ position: "absolute", width: screenWidth * 0.3, height: screenHeight * 0.17, top: screenHeight * 0.27, left: screenWidth * 0.35 }} resizeMode="contain" />
        )}
        <Image
          source={getCatImage()}
          style={
            isEating
              ? { position: "absolute", width: screenWidth * 0.2, height: screenHeight * 0.12, bottom: screenHeight * 0.13, alignSelf: "center" }
              : { position: "absolute", width: screenWidth * 0.2, height: screenHeight * 0.12, bottom: screenHeight * 0.13, alignSelf: "center" }
          }
          resizeMode="contain"
        />
      </View>
      <View style={[sharedStyles.container, { backgroundColor: "transparent" }]}>
        <View style={[sharedStyles.topRow, { alignItems: "flex-start" }]}>
          <View style={{ flex: 1 }}>

            <View style={{ width: 150, height: 20, position: "relative", marginBottom: 6, right: 10 }}>
              <View style={{ position: "absolute", width: `${petHealth}%`, height: "100%", backgroundColor: "rgb(202, 8, 8)", top: 5, left: 13 }} />
              <Image
                source={require('@/assets/images/icons/health_bar.png')}
                style={{ position: "absolute", width: "120%", height: "250%", left: -12, top: -10 }}
                resizeMode="contain"
              />
            </View>

            <View style={{ width: 150, height: 20, position: "relative", marginBottom: 6, bottom: -4, right: 10 }}>
              <View style={{ position: "absolute", width: `${displayHappiness}%`, height: "80%", backgroundColor: "gold", top: 6, left: 13, borderRadius: 4 }} />
              <Image
                source={getHappyBarImage()}
                style={{ position: "absolute", width: "120%", height: "250%", left: -12, top: -10 }}
                resizeMode="contain"
              />
            </View>
          </View>
          <CoinDisplay amount={coinBal} themeColors={themeColors} />
        </View>

        <View style={{ position: "absolute", left: screenWidth * 0.02, top: screenHeight * 0.17 }}>
          <Pressable
            onPress={() => setOpenPanel(openPanel === "food" ? null : "food")}
            style={{
              width: screenWidth * 0.11, height: screenWidth * 0.11,
              backgroundColor: openPanel === "food" ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.25)",
              borderRadius: 8, justifyContent: "center", alignItems: "center", marginBottom: screenHeight * 0.015, marginLeft: screenWidth * 0.008,
            }}
          >
            <Image source={require('@/assets/images/icons/food_icon.png')} style={{ width: screenWidth * 0.14, height: screenWidth * 0.14 }} resizeMode="contain" />
          </Pressable>

          <Pressable
            onPress={() => setOpenPanel(openPanel === "clothing" ? null : "clothing")}
            style={{
              width: screenWidth * 0.11, height: screenWidth * 0.11,
              backgroundColor: openPanel === "clothing" ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.25)",
              borderRadius: 8, justifyContent: "center", alignItems: "center", marginBottom: screenHeight * 0.015, marginLeft: screenWidth * 0.008,
            }}
          >
            <Image source={require('@/assets/images/icons/tshirt_icon.png')} style={{ width: screenWidth * 0.11, height: screenWidth * 0.11 }} resizeMode="contain" />
          </Pressable>

          <Pressable
            onPress={() => setOpenPanel(openPanel === "furniture" ? null : "furniture")}
            style={{
              width: screenWidth * 0.11, height: screenWidth * 0.11,
              backgroundColor: openPanel === "furniture" ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.25)",
              borderRadius: 8, justifyContent: "center", alignItems: "center", marginBottom: screenHeight * 0.015, marginLeft: screenWidth * 0.008,
            }}
          >
            <Image source={require('@/assets/images/icons/furniture_icon.png')} style={{ width: screenWidth * 0.11, height: screenWidth * 0.11 }} resizeMode="contain" />
          </Pressable>

          <Pressable
            onPress={() => setOpenPanel(openPanel === "room" ? null : "room")}
            style={{
              width: screenWidth * 0.11, height: screenWidth * 0.11,
              backgroundColor: openPanel === "room" ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.25)",
              borderRadius: 8, justifyContent: "center", alignItems: "center", marginLeft: screenWidth * 0.008,
            }}
          >
            <Image source={require('@/assets/images/icons/paint_icon.png')} style={{ width: screenWidth * 0.11, height: screenWidth * 0.11 }} resizeMode="contain" />
          </Pressable>
        </View>

        <View style={sharedStyles.demoCorner}>
          <AppButton onPress={() => decreaseHealth(50)} label="Decay HP" themeColors={themeColors} small transparent />
          <AppButton onPress={() => decreaseHappiness(50)} label="Decay Mood" themeColors={themeColors} small transparent />
          <AppButton onPress={resetInventory} label="Reset Inventory" themeColors={themeColors} small transparent />
        </View>

        {openPanel && (
          <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 150, backgroundColor: themeColors.background, padding: 10 }}>
            <ScrollView horizontal contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center" }}>
              {openPanel === "food" && foodInventory.filter(item => item.quantity > 0).length === 0 && (
                <Text style={{ color: themeColors.text, textAlign: "center", fontSize: 20, paddingHorizontal: 20, fontFamily: "Pixgamer" }}>
                  Visit the marketplace to buy food!
                </Text>
              )}
              {openPanel === "food" &&
                foodInventory
                  .filter(item => item.quantity > 0)
                  .map(item => (
                    <InventoryItemCard
                      key={item.id}
                      name={item.name}
                      quantity={item.quantity}
                      icon={item.icon}
                      onPress={() => feedPet(item.id)}
                      themeColors={themeColors}
                    />
                  ))}

              {openPanel === "clothing" && clothing.length === 0 && (
                <Text style={{ color: themeColors.text, textAlign: "center", fontSize: 20, paddingHorizontal: 20, fontFamily: "Pixgamer" }}>
                  Visit the marketplace to buy clothes!
                </Text>
              )}
              {openPanel === "clothing" &&
                clothing.map(hat => (
                  <InventoryItemCard
                    key={hat.id}
                    name={hat.name}
                    icon={hat.icon}
                    active={hat.equipped}
                    onPress={() => equipClothing(hat.id)}
                    themeColors={themeColors}
                  />
                ))}

              {openPanel === "furniture" && furnitureOwned.length === 0 && (
                <Text style={{ color: themeColors.text, textAlign: "center", fontSize: 20, paddingHorizontal: 20, fontFamily: "Pixgamer" }}>
                  Visit the marketplace to buy furniture!
                </Text>
              )}
              {openPanel === "furniture" &&
                furnitureOwned.map(item => (
                  <InventoryItemCard
                    key={item.id}
                    name={item.name}
                    icon={item.icon}
                    active={item.placed}
                    onPress={() => placeFurniture(item.id)}
                    themeColors={themeColors}
                  />
                ))}
              {openPanel === "room" && rooms.length === 0 && (
                <Text style={{ color: themeColors.text, textAlign: "center", fontSize: 17, paddingHorizontal: 20, fontFamily: "Pixgamer" }}>
                  Visit the marketplace to buy more rooms!
                </Text>
              )}
              {openPanel === "room" &&
                rooms.map(room => (
                  <InventoryItemCard
                    key={room.id}
                    name={room.name}
                    icon={room.icon}
                    active={room.equipped}
                    onPress={() => equipRoom(room.id)}
                    themeColors={themeColors}
                  />
                ))}
            </ScrollView>
            <AppButton onPress={() => setOpenPanel(null)} label="Close" fullWidth themeColors={themeColors} />
          </View>
        )}
      </View>
    </View>
  );
}