workflow {
    def l = [1, 2]
    println(l.add(3))
    l << 4
    println(l)
    println(l.addAll([5, 6]))
    println(l.addAll([]))
    println(l.remove(0))
    println(l)
    println(l.removeAt(0))
    println(l)
    println(l.removeAll([5]))
    println(l.removeAll([99]))
    println(l)
    println(l.add(0, 9))
    println(l)
    println(l.addAll(1, [7, 8]))
    println(l)
    println(l.pop())
    println(l.push(7))
    println(l)
    println(l.set(0, 1))
    println(l)
    println(l.removeIf { n -> n > 3 })
    println(l.removeAll { n -> n == 7 })
    println(l)
    println(l.isEmpty())
    println(l.clear())
    println(l)

    def names = ['a', 'b', 'a']
    println(names.remove('a'))
    println(names.remove('z'))
    println(names)

    def a = [1, 2]
    def b = a
    b << 3
    println(a)
    def c = a + [4]
    c << 5
    println(a)
    println(c)

    def acc = []
    ['x', 'y'].each { s -> acc.add(s.toUpperCase()) }
    println(acc)
}
