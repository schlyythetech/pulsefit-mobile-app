import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Dumbbell, Filter, Search, X } from 'lucide-react-native';
import { ExerciseCard } from '@/components/exercises/ExerciseCard';
import { Input } from '@/components/ui/Input';
import { WorkoutCard } from '@/components/workouts/WorkoutCard';
import { BorderRadius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/store/themeStore';
import { useWorkoutStore } from '@/store/workoutStore';

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'strength', label: 'Strength' },
  { id: 'upper_body', label: 'Upper Body' },
  { id: 'lower_body', label: 'Lower Body' },
  { id: 'full_body', label: 'Full Body' },
  { id: 'core', label: 'Core' },
  { id: 'hiit', label: 'HIIT / Cardio' },
];

export default function WorkoutsScreen() {
  const { colors } = useTheme();
  const workouts = useWorkoutStore((s) => s.workouts);
  const exercises = useWorkoutStore((s) => s.exercises);

  const [activeTab, setActiveTab] = useState<'workouts' | 'exercises'>('workouts');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');

  // Filter workouts
  const filteredWorkouts = useMemo(() => {
    return workouts.filter((w) => {
      const matchesSearch =
        w.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.targetMuscles.some((m) => m.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory =
        selectedCategory === 'all' || w.category === selectedCategory;

      const matchesDifficulty =
        selectedDifficulty === 'all' || w.difficulty === selectedDifficulty;

      return matchesSearch && matchesCategory && matchesDifficulty;
    });
  }, [workouts, searchQuery, selectedCategory, selectedDifficulty]);

  // Filter exercises
  const filteredExercises = useMemo(() => {
    return exercises.filter((e) => {
      const matchesSearch =
        e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.targetMuscle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.equipment.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDifficulty =
        selectedDifficulty === 'all' || e.difficulty === selectedDifficulty;

      return matchesSearch && matchesDifficulty;
    });
  }, [exercises, searchQuery, selectedDifficulty]);

  const renderWorkoutItem = useCallback(
    ({ item }: { item: (typeof workouts)[number] }) => <WorkoutCard workout={item} />,
    []
  );

  const renderExerciseItem = useCallback(
    ({ item }: { item: (typeof exercises)[number] }) => <ExerciseCard exercise={item} />,
    []
  );

  const keyExtractor = useCallback((item: { id: string }) => item.id, []);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Workout Hub</Text>
        <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
          Find routines & master exercise form
        </Text>
      </View>

      {/* Main Switcher: Workouts vs Exercises */}
      <View
        style={[
          styles.tabSwitcher,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.switcherBtn,
            activeTab === 'workouts' && { backgroundColor: colors.primary },
          ]}
          onPress={() => setActiveTab('workouts')}
        >
          <Text
            style={[
              styles.switcherText,
              {
                color: activeTab === 'workouts' ? colors.textOnPrimary : colors.textSecondary,
              },
            ]}
          >
            Routines ({filteredWorkouts.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.switcherBtn,
            activeTab === 'exercises' && { backgroundColor: colors.primary },
          ]}
          onPress={() => setActiveTab('exercises')}
        >
          <Text
            style={[
              styles.switcherText,
              {
                color: activeTab === 'exercises' ? colors.textOnPrimary : colors.textSecondary,
              },
            ]}
          >
            Exercise Guide ({filteredExercises.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <Input
          placeholder={activeTab === 'workouts' ? 'Search workout routines...' : 'Search exercises, muscle...'}
          value={searchQuery}
          onChangeText={setSearchQuery}
          leftIcon={<Search size={18} color={colors.textMuted} />}
          rightIcon={
            searchQuery ? <X size={16} color={colors.textMuted} /> : undefined
          }
          onRightIconPress={() => setSearchQuery('')}
          containerStyle={{ marginBottom: 0 }}
        />
      </View>

      {/* Category Pills (Workouts view) */}
      {activeTab === 'workouts' && (
        <View style={styles.categoriesContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              const renderWorkoutItem = useCallback(
    ({ item }: { item: (typeof workouts)[number] }) => <WorkoutCard workout={item} />,
    []
  );

  const renderExerciseItem = useCallback(
    ({ item }: { item: (typeof exercises)[number] }) => <ExerciseCard exercise={item} />,
    []
  );

  const keyExtractor = useCallback((item: { id: string }) => item.id, []);

  return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryPill,
                    {
                      backgroundColor: isSelected ? colors.surfaceHover : colors.surfaceElevated,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setSelectedCategory(cat.id)}
                >
                  <Text
                    style={[
                      styles.categoryPillText,
                      {
                        color: isSelected ? colors.primary : colors.textSecondary,
                        fontWeight: isSelected ? Typography.weights.bold : Typography.weights.medium,
                      },
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Difficulty Filter Chips */}
      <View style={styles.difficultyFilterRow}>
        <View style={styles.difficultyLabelRow}>
          <Filter size={12} color={colors.textMuted} />
          <Text style={[styles.difficultyLabel, { color: colors.textMuted }]}>Difficulty:</Text>
        </View>
        {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((level) => {
          const isSelected = selectedDifficulty === level;
          const renderWorkoutItem = useCallback(
    ({ item }: { item: (typeof workouts)[number] }) => <WorkoutCard workout={item} />,
    []
  );

  const renderExerciseItem = useCallback(
    ({ item }: { item: (typeof exercises)[number] }) => <ExerciseCard exercise={item} />,
    []
  );

  const keyExtractor = useCallback((item: { id: string }) => item.id, []);

  return (
            <TouchableOpacity
              key={level}
              style={[
                styles.diffChip,
                {
                  backgroundColor: isSelected ? colors.primaryGlow : colors.surfaceCard,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setSelectedDifficulty(level)}
            >
              <Text
                style={[
                  styles.diffChipText,
                  {
                    color: isSelected ? colors.primary : colors.textMuted,
                    fontWeight: isSelected ? Typography.weights.bold : Typography.weights.medium,
                  },
                ]}
              >
                {level}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Content List */}
      {activeTab === 'workouts' ? (
        <FlatList
          data={filteredWorkouts}
          keyExtractor={keyExtractor}
          renderItem={renderWorkoutItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={5}
          removeClippedSubviews
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Dumbbell size={36} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No workouts found</Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Try adjusting your search terms or filters
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={filteredExercises}
          keyExtractor={keyExtractor}
          renderItem={renderExerciseItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Dumbbell size={36} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No exercises found</Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Try typing a different muscle or movement
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: Typography.sizes.title1,
    fontWeight: Typography.weights.heavy,
  },
  headerSub: {
    fontSize: Typography.sizes.caption,
    marginTop: 2,
  },
  tabSwitcher: {
    flexDirection: 'row',
    borderRadius: BorderRadius.md,
    marginHorizontal: Spacing.lg,
    padding: 4,
    marginBottom: Spacing.md,
    borderWidth: 1,
  },
  switcherBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
  },
  switcherText: {
    fontSize: Typography.sizes.subhead,
    fontWeight: Typography.weights.bold,
  },
  searchContainer: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  categoriesContainer: {
    marginBottom: Spacing.sm,
  },
  categoryScroll: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  categoryPill: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  categoryPillText: {
    fontSize: Typography.sizes.caption,
  },
  difficultyFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    gap: 8,
  },
  difficultyLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  difficultyLabel: {
    fontSize: Typography.sizes.tiny,
    textTransform: 'uppercase',
  },
  diffChip: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  diffChipText: {
    fontSize: Typography.sizes.tiny,
    textTransform: 'capitalize',
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: Typography.sizes.title3,
    fontWeight: Typography.weights.bold,
    marginTop: Spacing.md,
  },
  emptySub: {
    fontSize: Typography.sizes.caption,
    marginTop: 4,
  },
});
