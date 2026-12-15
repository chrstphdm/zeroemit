workflow {
    def x = 1
    try {
        println('ok')
    } catch (_e) {
        println('never')
    }
    try {
        println('abc'.toInteger())
    } catch (e) {
        println(e.message)
    }
    try {
        println(1 / 0)
    } catch (e) {
        println(e.message)
    }
    try {
        println(1 % 0)
    } catch (e) {
        println(e.message)
    }
    try {
        println('abc'.toInteger())
    } catch (_e: NumberFormatException) {
        println('number format')
    }
    try {
        println('abc'.toInteger())
    } catch (_e: IOException) {
        println('io')
    } catch (_e) {
        println('other')
    }
    try {
        println('abc'.toInteger())
    } catch (_e: Exception) {
        println('exception')
    }
    try {
        println('abc'.toInteger())
    } catch (_e: IllegalArgumentException) {
        println('illegal argument')
    }
    try {
        println('abc'.toInteger())
    } catch (_e: IOException | NumberFormatException) {
        println('one of two')
    }
    try {
        println('abc'.toInteger())
    } catch (e) {
        println(e)
    }
    try {
        println('abc' as Integer)
    } catch (e: NumberFormatException) {
        println(e.message)
    }
    def none = null
    try {
        println(none.size())
    } catch (e: NullPointerException) {
        println(e.message)
    }
    try {
        x = 2
        println('abc'.toInteger())
    } catch (_e) {
        x = 3
    }
    println(x)
    try {
        println([1, 2][-9])
    } catch (e: IndexOutOfBoundsException) {
        println(e.message)
    }
    assert 1 + 1 == 2
    assert 'a'
    assert x == 3 : 'x should be 3'
    println('asserts passed')
}
